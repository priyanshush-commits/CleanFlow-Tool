import type { CellValue, ColumnProfile, Dataset } from "./types";

/* ----------------------------- helpers ---------------------------------- */

export function numericValues(rows: Record<string, CellValue>[], col: string): number[] {
  const out: number[] = [];
  for (const r of rows) {
    const v = r[col];
    if (typeof v === "number" && Number.isFinite(v)) out.push(v);
  }
  return out;
}

export function categoricalValues(rows: Record<string, CellValue>[], col: string): string[] {
  const out: string[] = [];
  for (const r of rows) {
    const v = r[col];
    if (v === null || v === undefined) continue;
    out.push(v instanceof Date ? v.toISOString() : String(v));
  }
  return out;
}

/* ------------------------- distributions -------------------------------- */

export interface HistBin {
  bin: string;
  x0: number;
  x1: number;
  count: number;
}

export function histogram(values: number[], bins = 20): HistBin[] {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ bin: min.toFixed(2), x0: min, x1: max, count: values.length }];
  const width = (max - min) / bins;
  const buckets = Array.from({ length: bins }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    count: 0,
  }));
  for (const v of values) {
    let i = Math.floor((v - min) / width);
    if (i >= bins) i = bins - 1;
    buckets[i].count++;
  }
  return buckets.map((b) => ({
    ...b,
    bin: `${short(b.x0)}–${short(b.x1)}`,
  }));
}

function short(n: number): string {
  if (Math.abs(n) >= 1000) return n.toFixed(0);
  return n.toFixed(2);
}

/* ------------------------- top categories ------------------------------- */

export interface CatCount {
  name: string;
  count: number;
}

export function topCategories(values: string[], limit = 12): CatCount[] {
  const map = new Map<string, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return Array.from(map, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/* ------------------------- box plot ------------------------------------- */

export interface BoxStats {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  outliers: number[];
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const b = Math.floor(pos);
  const rest = pos - b;
  return sorted[b + 1] !== undefined ? sorted[b] + rest * (sorted[b + 1] - sorted[b]) : sorted[b];
}

export function boxStats(values: number[]): BoxStats | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const q1 = quantile(s, 0.25);
  const median = quantile(s, 0.5);
  const q3 = quantile(s, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  const outliers = s.filter((v) => v < lo || v > hi);
  return {
    min: Math.max(s[0], lo),
    q1,
    median,
    q3,
    max: Math.min(s[s.length - 1], hi),
    iqr,
    outliers,
  };
}

/* ------------------------- correlation ---------------------------------- */

export interface CorrelationCell {
  x: string;
  y: string;
  r: number;
}

export function correlationMatrix(
  rows: Record<string, CellValue>[],
  numericCols: string[],
): CorrelationCell[] {
  const out: CorrelationCell[] = [];
  const cache: Record<string, number[]> = {};
  for (const c of numericCols) cache[c] = numericValues(rows, c);
  for (const a of numericCols) {
    for (const b of numericCols) {
      out.push({ x: a, y: b, r: pearson(cache[a], cache[b], rows, a, b) });
    }
  }
  return out;
}

function pearson(
  _av: number[],
  _bv: number[],
  rows: Record<string, CellValue>[],
  aCol: string,
  bCol: string,
): number {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const r of rows) {
    const x = r[aCol];
    const y = r[bCol];
    if (
      typeof x === "number" &&
      typeof y === "number" &&
      Number.isFinite(x) &&
      Number.isFinite(y)
    ) {
      xs.push(x);
      ys.push(y);
    }
  }
  const n = xs.length;
  if (n < 2) return aCol === bCol ? 1 : 0;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0,
    dx = 0,
    dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : Math.max(-1, Math.min(1, num / den));
}

/* ------------------------- scatter sample ------------------------------- */

export function scatterSample(
  rows: Record<string, CellValue>[],
  x: string,
  y: string,
  cap = 2000,
): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const step = Math.max(1, Math.floor(rows.length / cap));
  for (let i = 0; i < rows.length; i += step) {
    const a = rows[i][x];
    const b = rows[i][y];
    if (
      typeof a === "number" &&
      typeof b === "number" &&
      Number.isFinite(a) &&
      Number.isFinite(b)
    ) {
      out.push({ x: a, y: b });
    }
  }
  return out;
}

/* ------------------------- time series ---------------------------------- */

export interface TimePoint {
  t: string;
  ts: number;
  value: number;
}

export function timeSeries(
  rows: Record<string, CellValue>[],
  dateCol: string,
  valueCol: string,
  bucket: "day" | "week" | "month" = "month",
): TimePoint[] {
  const map = new Map<number, { sum: number; count: number }>();
  for (const r of rows) {
    const d = r[dateCol];
    const v = r[valueCol];
    if (!(d instanceof Date) || typeof v !== "number" || !Number.isFinite(v)) continue;
    const key = bucketKey(d, bucket);
    const cur = map.get(key) ?? { sum: 0, count: 0 };
    cur.sum += v;
    cur.count++;
    map.set(key, cur);
  }
  return Array.from(map, ([ts, { sum, count }]) => ({
    ts,
    t: formatBucket(ts, bucket),
    value: sum / count,
  })).sort((a, b) => a.ts - b.ts);
}

function bucketKey(d: Date, b: "day" | "week" | "month"): number {
  const dt = new Date(d);
  dt.setHours(0, 0, 0, 0);
  if (b === "day") return dt.getTime();
  if (b === "week") {
    const day = dt.getDay();
    dt.setDate(dt.getDate() - day);
    return dt.getTime();
  }
  return new Date(dt.getFullYear(), dt.getMonth(), 1).getTime();
}

function formatBucket(ts: number, b: "day" | "week" | "month"): string {
  const d = new Date(ts);
  if (b === "month") return d.toLocaleString("en", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en", { month: "short", day: "numeric" });
}

/* ------------------------- outlier / duplicate detection ---------------- */

export function outlierCount(profile: ColumnProfile, values: number[]): number {
  if (profile.type !== "numeric" || !values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const q1 = quantile(s, 0.25);
  const q3 = quantile(s, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  let n = 0;
  for (const v of values) if (v < lo || v > hi) n++;
  return n;
}

export function totalOutliers(dataset: Dataset): number {
  let n = 0;
  for (const p of dataset.profile.columnProfiles) {
    if (p.type === "numeric") n += outlierCount(p, numericValues(dataset.rows, p.name));
  }
  return n;
}

/* ------------------------- chart recommendations ------------------------ */

export type ChartRec =
  | { kind: "histogram"; col: string }
  | { kind: "bar"; col: string }
  | { kind: "pie"; col: string }
  | { kind: "line"; x: string; y: string }
  | { kind: "scatter"; x: string; y: string }
  | { kind: "correlation"; cols: string[] }
  | { kind: "box"; col: string };

export function recommendCharts(dataset: Dataset): ChartRec[] {
  const p = dataset.profile;
  const num = p.columnProfiles.filter((c) => c.type === "numeric").map((c) => c.name);
  const cat = p.columnProfiles.filter((c) => c.type === "categorical").map((c) => c.name);
  const dt = p.columnProfiles.filter((c) => c.type === "datetime").map((c) => c.name);

  const out: ChartRec[] = [];
  num.slice(0, 4).forEach((c) => out.push({ kind: "histogram", col: c }));
  cat.slice(0, 3).forEach((c) => out.push({ kind: "bar", col: c }));
  if (cat[0]) out.push({ kind: "pie", col: cat[0] });
  if (dt[0] && num[0]) out.push({ kind: "line", x: dt[0], y: num[0] });
  if (num.length >= 2) out.push({ kind: "scatter", x: num[0], y: num[1] });
  if (num.length >= 2) out.push({ kind: "correlation", cols: num.slice(0, 8) });
  num.slice(0, 3).forEach((c) => out.push({ kind: "box", col: c }));
  return out;
}
