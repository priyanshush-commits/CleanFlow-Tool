import type { CellValue, ColumnProfile, ColumnType, DatasetProfile } from "./types";

const DATE_RE =
  /^(\d{4}-\d{1,2}-\d{1,2})(?:[T ]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export function isMissing(v: CellValue): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === "number") return Number.isNaN(v);
  if (typeof v === "string") {
    const t = v.trim().toLowerCase();
    return t === "" || t === "na" || t === "n/a" || t === "null" || t === "none";
  }
  return false;
}

export function coerce(raw: unknown): CellValue {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number" || typeof raw === "boolean") return raw;
  if (raw instanceof Date) return raw;
  const s = String(raw).trim();
  if (s === "") return null;
  const low = s.toLowerCase();
  if (low === "true") return true;
  if (low === "false") return false;
  if (low === "null" || low === "na" || low === "n/a" || low === "none") return null;
  // number
  if (/^-?\d+(\.\d+)?$/.test(s) || /^-?\d+(\.\d+)?[eE][-+]?\d+$/.test(s)) {
    const n = Number(s);
    if (!Number.isNaN(n)) return n;
  }
  // date
  if (DATE_RE.test(s)) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return s;
}

function inferType(values: CellValue[]): ColumnType {
  let num = 0,
    bool = 0,
    date = 0,
    total = 0;
  const uniques = new Set<string>();
  for (const v of values) {
    if (isMissing(v)) continue;
    total++;
    if (typeof v === "number") num++;
    else if (typeof v === "boolean") bool++;
    else if (v instanceof Date) date++;
    uniques.add(String(v));
    if (total > 500) break;
  }
  if (total === 0) return "text";
  if (bool / total > 0.95) return "boolean";
  if (num / total > 0.9) return "numeric";
  if (date / total > 0.9) return "datetime";
  if (uniques.size / total < 0.5 && uniques.size < 50) return "categorical";
  return "text";
}

export function profileColumn(name: string, values: CellValue[]): ColumnProfile {
  const n = values.length;
  let missing = 0;
  const uniques = new Set<string>();
  for (const v of values) {
    if (isMissing(v)) missing++;
    else uniques.add(v instanceof Date ? v.toISOString() : String(v));
  }
  const type = inferType(values);
  const profile: ColumnProfile = {
    name,
    type,
    missing,
    missingPct: n === 0 ? 0 : (missing / n) * 100,
    unique: uniques.size,
    sample: values.slice(0, 5),
  };
  if (type === "numeric") {
    const nums: number[] = [];
    for (const v of values) if (typeof v === "number" && !Number.isNaN(v)) nums.push(v);
    if (nums.length) {
      nums.sort((a, b) => a - b);
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const mid = Math.floor(nums.length / 2);
      const median = nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
      const variance = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / nums.length;
      profile.min = nums[0];
      profile.max = nums[nums.length - 1];
      profile.mean = mean;
      profile.median = median;
      profile.std = Math.sqrt(variance);
    }
  } else if (type === "datetime") {
    let min: Date | undefined, max: Date | undefined;
    for (const v of values) {
      if (v instanceof Date) {
        if (!min || v < min) min = v;
        if (!max || v > max) max = v;
      }
    }
    profile.min = min?.toISOString();
    profile.max = max?.toISOString();
  }
  return profile;
}

export function estimateMemory(rows: Record<string, CellValue>[], columns: string[]): number {
  // Rough estimate — average per-value bytes * cells
  let bytes = 0;
  const sample = rows.slice(0, Math.min(rows.length, 500));
  for (const r of sample) {
    for (const c of columns) {
      const v = r[c];
      if (v === null || v === undefined) bytes += 4;
      else if (typeof v === "number") bytes += 8;
      else if (typeof v === "boolean") bytes += 4;
      else if (v instanceof Date) bytes += 8;
      else bytes += 2 * String(v).length + 16;
    }
  }
  if (sample.length === 0) return 0;
  const perRow = bytes / sample.length;
  return Math.round(perRow * rows.length);
}

export function countDuplicates(rows: Record<string, CellValue>[], columns: string[]): number {
  const seen = new Set<string>();
  let dupes = 0;
  for (const r of rows) {
    const key = columns
      .map((c) => {
        const v = r[c];
        return v instanceof Date ? v.toISOString() : String(v ?? "");
      })
      .join("\u0001");
    if (seen.has(key)) dupes++;
    else seen.add(key);
  }
  return dupes;
}

export function buildProfile(rows: Record<string, CellValue>[], columns: string[]): DatasetProfile {
  const colProfiles = columns.map((c) =>
    profileColumn(
      c,
      rows.map((r) => r[c] ?? null),
    ),
  );
  const missingTotal = colProfiles.reduce((s, c) => s + c.missing, 0);
  const totalCells = rows.length * columns.length || 1;
  const duplicateRows = countDuplicates(rows, columns);
  const memoryBytes = estimateMemory(rows, columns);

  const numericCols = colProfiles.filter((c) => c.type === "numeric").length;
  const categoricalCols = colProfiles.filter((c) => c.type === "categorical").length;
  const booleanCols = colProfiles.filter((c) => c.type === "boolean").length;
  const datetimeCols = colProfiles.filter((c) => c.type === "datetime").length;
  const textCols = colProfiles.filter((c) => c.type === "text").length;

  // Quality score (0-100)
  const completeness = 1 - missingTotal / totalCells;
  const uniqueness = rows.length === 0 ? 1 : 1 - duplicateRows / rows.length;
  const validity =
    colProfiles.length === 0
      ? 1
      : colProfiles.reduce((s, c) => s + (c.type === "text" ? 0.6 : 1), 0) / colProfiles.length;
  const consistency =
    colProfiles.length === 0
      ? 1
      : 1 -
        colProfiles.reduce((s, c) => s + Math.min(c.missingPct / 100, 1), 0) / colProfiles.length;

  const qualityScore = Math.round(
    (completeness * 0.4 + uniqueness * 0.25 + validity * 0.2 + consistency * 0.15) * 100,
  );

  return {
    rows: rows.length,
    columns: columns.length,
    memoryBytes,
    missingTotal,
    duplicateRows,
    numericCols,
    categoricalCols,
    booleanCols,
    datetimeCols,
    textCols,
    qualityScore,
    columnProfiles: colProfiles,
  };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(2)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}
