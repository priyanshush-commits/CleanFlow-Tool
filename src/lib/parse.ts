import Papa from "papaparse";
import * as XLSX from "xlsx";
import { buildProfile, coerce } from "./profile";
import type { CellValue, Dataset } from "./types";

const MAX_BYTES = 200 * 1024 * 1024; // 200MB
const ALLOWED_EXT = [".csv", ".tsv", ".txt", ".xlsx", ".xls"];

export interface ParseProgress {
  phase: "reading" | "parsing" | "profiling" | "done";
  pct: number;
}

export function validateFile(file: File): string | null {
  if (file.size > MAX_BYTES) return "File exceeds 200MB limit.";
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXT.some((e) => name.endsWith(e)))
    return `Unsupported extension. Allowed: ${ALLOWED_EXT.join(", ")}`;
  // Sanitize filename check
  if (/[<>:"/\\|?*\x00-\x1f]/.test(file.name.replace(/^.*[\\/]/, "")))
    return "Filename contains invalid characters.";
  return null;
}

function sanitizeName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 120);
}

async function parseCSV(
  file: File,
  onProgress: (p: ParseProgress) => void,
): Promise<{ columns: string[]; rows: Record<string, CellValue>[] }> {
  return new Promise((resolve, reject) => {
    const rows: Record<string, CellValue>[] = [];
    let columns: string[] = [];
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      worker: false,
      dynamicTyping: false,
      chunkSize: 1024 * 512,
      chunk: (results, _parser) => {
        if (!columns.length && results.meta.fields) columns = results.meta.fields;
        for (const raw of results.data) {
          const rec: Record<string, CellValue> = {};
          for (const c of columns) rec[c] = coerce(raw[c]);
          rows.push(rec);
        }
        const pct = Math.min(95, Math.round((results.meta.cursor / file.size) * 90) + 5);
        onProgress({ phase: "parsing", pct });
      },
      complete: () => resolve({ columns, rows }),
      error: (err) => reject(err),
    });
  });
}

async function parseExcel(
  file: File,
  onProgress: (p: ParseProgress) => void,
): Promise<{ columns: string[]; rows: Record<string, CellValue>[] }> {
  onProgress({ phase: "reading", pct: 10 });
  const buf = await file.arrayBuffer();
  onProgress({ phase: "parsing", pct: 40 });
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const first = wb.SheetNames[0];
  const sheet = wb.Sheets[first];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: true,
  });
  const columns = json.length
    ? Object.keys(json[0])
    : (XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: null })[0]?.map(String) ??
      []);
  const rows: Record<string, CellValue>[] = json.map((r) => {
    const rec: Record<string, CellValue> = {};
    for (const c of columns) rec[c] = coerce(r[c]);
    return rec;
  });
  onProgress({ phase: "parsing", pct: 90 });
  return { columns, rows };
}

export async function parseFile(
  file: File,
  onProgress: (p: ParseProgress) => void = () => {},
): Promise<Dataset> {
  const err = validateFile(file);
  if (err) throw new Error(err);

  onProgress({ phase: "reading", pct: 3 });
  const name = file.name.toLowerCase();
  const isExcel = name.endsWith(".xlsx") || name.endsWith(".xls");
  const { columns, rows } = isExcel
    ? await parseExcel(file, onProgress)
    : await parseCSV(file, onProgress);

  onProgress({ phase: "profiling", pct: 97 });
  const profile = buildProfile(rows, columns);
  onProgress({ phase: "done", pct: 100 });

  return {
    id: crypto.randomUUID(),
    name: sanitizeName(file.name),
    createdAt: Date.now(),
    columns,
    rows,
    profile,
  };
}
