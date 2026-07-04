export type CellValue = string | number | boolean | Date | null;

export type ColumnType = "numeric" | "categorical" | "boolean" | "datetime" | "text";

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  missing: number;
  missingPct: number;
  unique: number;
  min?: number | string;
  max?: number | string;
  mean?: number;
  median?: number;
  std?: number;
  sample: CellValue[];
}

export interface DatasetProfile {
  rows: number;
  columns: number;
  memoryBytes: number;
  missingTotal: number;
  duplicateRows: number;
  numericCols: number;
  categoricalCols: number;
  booleanCols: number;
  datetimeCols: number;
  textCols: number;
  qualityScore: number;
  columnProfiles: ColumnProfile[];
}

export interface Dataset {
  id: string;
  name: string;
  createdAt: number;
  columns: string[];
  rows: Record<string, CellValue>[];
  profile: DatasetProfile;
}

export interface PipelineStep {
  id: string;
  kind:
    | "import"
    | "understand"
    | "clean"
    | "transform"
    | "relationships"
    | "measures"
    | "kpis"
    | "charts"
    | "dashboard"
    | "insights";
  title: string;
  purpose: string;
  algorithm: string;
  rowsAffected: number;
  columnsAffected: number;
  memoryBytes: number;
  executionMs: number;
  code: string;
  before?: { rows: number; columns: number };
  after?: { rows: number; columns: number };
  createdAt: number;
}
