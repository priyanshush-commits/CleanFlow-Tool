import type { CellValue, Dataset, PipelineStep } from "./types";
import { buildProfile, isMissing } from "./profile";
import { numericValues } from "./analytics";

function makeStep(
  partial: Omit<PipelineStep, "id" | "createdAt" | "kind"> & { kind: PipelineStep["kind"] },
): PipelineStep {
  return {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    ...partial,
  };
}

function reprofile(
  dataset: Dataset,
  rows: Record<string, CellValue>[],
  columns: string[],
): Dataset {
  return {
    ...dataset,
    rows,
    columns,
    profile: buildProfile(rows, columns),
  };
}

/* ------------------------- missing values ------------------------------- */

export function dropMissing(
  dataset: Dataset,
  cols: string[] | null,
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const targets = cols?.length ? cols : dataset.columns;
  const before = dataset.rows.length;
  const rows = dataset.rows.filter((r) => targets.every((c) => !isMissing(r[c])));
  const after = rows.length;
  const ds = reprofile(dataset, rows, dataset.columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "clean",
      title: `Drop rows with missing values`,
      purpose: `Remove rows where target columns contain null / NA / empty values.`,
      algorithm: `df.dropna(subset=${JSON.stringify(targets)})`,
      rowsAffected: before - after,
      columnsAffected: targets.length,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code: `df = df.dropna(subset=${JSON.stringify(targets)})`,
      before: { rows: before, columns: dataset.columns.length },
      after: { rows: after, columns: dataset.columns.length },
    }),
  };
}

export type FillStrategy = "mean" | "median" | "mode" | "zero" | "ffill" | "bfill";

export function fillMissing(
  dataset: Dataset,
  col: string,
  strategy: FillStrategy,
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const nums = numericValues(dataset.rows, col);
  let fill: CellValue = null;

  if (strategy === "mean" && nums.length) fill = nums.reduce((s, v) => s + v, 0) / nums.length;
  else if (strategy === "median" && nums.length) {
    const s = [...nums].sort((a, b) => a - b);
    fill = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  } else if (strategy === "mode") {
    const counts = new Map<string, { v: CellValue; n: number }>();
    for (const r of dataset.rows) {
      const v = r[col];
      if (isMissing(v)) continue;
      const k = v instanceof Date ? v.toISOString() : String(v);
      const cur = counts.get(k) ?? { v, n: 0 };
      cur.n++;
      counts.set(k, cur);
    }
    let best: { v: CellValue; n: number } | null = null;
    for (const c of counts.values()) if (!best || c.n > best.n) best = c;
    fill = best?.v ?? null;
  } else if (strategy === "zero") fill = 0;

  const rows = dataset.rows.map((r, i) => {
    if (!isMissing(r[col])) return r;
    let val = fill;
    if (strategy === "ffill") {
      for (let j = i - 1; j >= 0; j--)
        if (!isMissing(dataset.rows[j][col])) {
          val = dataset.rows[j][col];
          break;
        }
    } else if (strategy === "bfill") {
      for (let j = i + 1; j < dataset.rows.length; j++)
        if (!isMissing(dataset.rows[j][col])) {
          val = dataset.rows[j][col];
          break;
        }
    }
    return { ...r, [col]: val };
  });

  const affected = dataset.rows.filter((r) => isMissing(r[col])).length;
  const ds = reprofile(dataset, rows, dataset.columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "clean",
      title: `Fill missing in "${col}" (${strategy})`,
      purpose: `Impute missing values using the ${strategy} strategy.`,
      algorithm: `Impute · ${strategy}`,
      rowsAffected: affected,
      columnsAffected: 1,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code: `df['${col}'] = df['${col}'].fillna(df['${col}'].${strategy}())`,
      before: { rows: dataset.rows.length, columns: dataset.columns.length },
      after: { rows: rows.length, columns: dataset.columns.length },
    }),
  };
}

/* ------------------------- duplicates ----------------------------------- */

export function removeDuplicates(dataset: Dataset): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const before = dataset.rows.length;
  const seen = new Set<string>();
  const rows: Record<string, CellValue>[] = [];
  for (const r of dataset.rows) {
    const key = dataset.columns
      .map((c) => (r[c] instanceof Date ? (r[c] as Date).toISOString() : String(r[c] ?? "")))
      .join("\u0001");
    if (!seen.has(key)) {
      seen.add(key);
      rows.push(r);
    }
  }
  const ds = reprofile(dataset, rows, dataset.columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "clean",
      title: "Remove duplicate rows",
      purpose: "Drop exact duplicate rows across all columns.",
      algorithm: "df.drop_duplicates()",
      rowsAffected: before - rows.length,
      columnsAffected: dataset.columns.length,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code: `df = df.drop_duplicates()`,
      before: { rows: before, columns: dataset.columns.length },
      after: { rows: rows.length, columns: dataset.columns.length },
    }),
  };
}

/* ------------------------- outliers ------------------------------------- */

export function removeOutliers(
  dataset: Dataset,
  col: string,
  method: "iqr" | "z" = "iqr",
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const nums = numericValues(dataset.rows, col);
  if (!nums.length) return { dataset, step: noop("clean", "No numeric data") };
  let lo = -Infinity,
    hi = Infinity;
  if (method === "iqr") {
    const s = [...nums].sort((a, b) => a - b);
    const q1 = s[Math.floor(s.length * 0.25)];
    const q3 = s[Math.floor(s.length * 0.75)];
    const iqr = q3 - q1;
    lo = q1 - 1.5 * iqr;
    hi = q3 + 1.5 * iqr;
  } else {
    const m = nums.reduce((a, b) => a + b, 0) / nums.length;
    const sd = Math.sqrt(nums.reduce((s, v) => s + (v - m) ** 2, 0) / nums.length);
    lo = m - 3 * sd;
    hi = m + 3 * sd;
  }
  const before = dataset.rows.length;
  const rows = dataset.rows.filter((r) => {
    const v = r[col];
    if (typeof v !== "number") return true;
    return v >= lo && v <= hi;
  });
  const ds = reprofile(dataset, rows, dataset.columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "clean",
      title: `Remove outliers in "${col}" (${method.toUpperCase()})`,
      purpose: `Filter rows whose ${col} falls outside acceptable range.`,
      algorithm: method === "iqr" ? "1.5×IQR fences" : "3σ z-score",
      rowsAffected: before - rows.length,
      columnsAffected: 1,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code:
        method === "iqr"
          ? `q1, q3 = df['${col}'].quantile([.25, .75])\niqr = q3 - q1\ndf = df[(df['${col}'] >= q1 - 1.5*iqr) & (df['${col}'] <= q3 + 1.5*iqr)]`
          : `z = (df['${col}'] - df['${col}'].mean()) / df['${col}'].std()\ndf = df[z.abs() <= 3]`,
      before: { rows: before, columns: dataset.columns.length },
      after: { rows: rows.length, columns: dataset.columns.length },
    }),
  };
}

/* ------------------------- column ops ----------------------------------- */

export function dropColumn(
  dataset: Dataset,
  col: string,
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const columns = dataset.columns.filter((c) => c !== col);
  const rows = dataset.rows.map((r) => {
    const { [col]: _drop, ...rest } = r;
    return rest as Record<string, CellValue>;
  });
  const ds = reprofile(dataset, rows, columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "transform",
      title: `Drop column "${col}"`,
      purpose: `Remove the ${col} column from the dataset.`,
      algorithm: "df.drop(columns=[...])",
      rowsAffected: rows.length,
      columnsAffected: 1,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code: `df = df.drop(columns=['${col}'])`,
      before: { rows: rows.length, columns: dataset.columns.length },
      after: { rows: rows.length, columns: columns.length },
    }),
  };
}

export function renameColumn(
  dataset: Dataset,
  from: string,
  to: string,
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  if (!to.trim() || to === from || dataset.columns.includes(to))
    return { dataset, step: noop("transform", "Rename skipped") };
  const columns = dataset.columns.map((c) => (c === from ? to : c));
  const rows = dataset.rows.map((r) => {
    const { [from]: v, ...rest } = r;
    return { ...rest, [to]: v } as Record<string, CellValue>;
  });
  const ds = reprofile(dataset, rows, columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "transform",
      title: `Rename "${from}" → "${to}"`,
      purpose: "Rename column for clarity.",
      algorithm: "df.rename()",
      rowsAffected: rows.length,
      columnsAffected: 1,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code: `df = df.rename(columns={'${from}': '${to}'})`,
      before: { rows: rows.length, columns: dataset.columns.length },
      after: { rows: rows.length, columns: columns.length },
    }),
  };
}

/* ------------------------- scaling / encoding --------------------------- */

export function scaleColumn(
  dataset: Dataset,
  col: string,
  method: "minmax" | "zscore",
): { dataset: Dataset; step: PipelineStep } {
  const t0 = performance.now();
  const nums = numericValues(dataset.rows, col);
  if (!nums.length) return { dataset, step: noop("transform", "No numeric data") };
  let transform: (v: number) => number;
  if (method === "minmax") {
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const range = max - min || 1;
    transform = (v) => (v - min) / range;
  } else {
    const m = nums.reduce((a, b) => a + b, 0) / nums.length;
    const sd = Math.sqrt(nums.reduce((s, v) => s + (v - m) ** 2, 0) / nums.length) || 1;
    transform = (v) => (v - m) / sd;
  }
  const rows = dataset.rows.map((r) => {
    const v = r[col];
    return typeof v === "number" ? { ...r, [col]: transform(v) } : r;
  });
  const ds = reprofile(dataset, rows, dataset.columns);
  return {
    dataset: ds,
    step: makeStep({
      kind: "transform",
      title: `Scale "${col}" (${method})`,
      purpose: `Normalize ${col} using ${method === "minmax" ? "min–max" : "z-score"} scaling.`,
      algorithm: method === "minmax" ? "MinMaxScaler" : "StandardScaler",
      rowsAffected: rows.length,
      columnsAffected: 1,
      memoryBytes: ds.profile.memoryBytes,
      executionMs: Math.round(performance.now() - t0),
      code:
        method === "minmax"
          ? `df['${col}'] = (df['${col}'] - df['${col}'].min()) / (df['${col}'].max() - df['${col}'].min())`
          : `df['${col}'] = (df['${col}'] - df['${col}'].mean()) / df['${col}'].std()`,
      before: { rows: rows.length, columns: dataset.columns.length },
      after: { rows: rows.length, columns: dataset.columns.length },
    }),
  };
}

/* ------------------------- helpers -------------------------------------- */

function noop(kind: PipelineStep["kind"], reason: string): PipelineStep {
  return makeStep({
    kind,
    title: reason,
    purpose: reason,
    algorithm: "—",
    rowsAffected: 0,
    columnsAffected: 0,
    memoryBytes: 0,
    executionMs: 0,
    code: `# ${reason}`,
  });
}
