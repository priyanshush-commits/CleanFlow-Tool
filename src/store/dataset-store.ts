import { create } from "zustand";
import type { Dataset, PipelineStep } from "@/lib/types";

interface DatasetState {
  dataset: Dataset | null;
  original: Dataset | null;
  pipeline: PipelineStep[];
  history: { dataset: Dataset; pipeline: PipelineStep[] }[];
  future: { dataset: Dataset; pipeline: PipelineStep[] }[];
  setDataset: (d: Dataset, initial?: boolean) => void;
  clear: () => void;
  applyStep: (result: { dataset: Dataset; step: PipelineStep }) => void;
  undo: () => void;
  redo: () => void;
  resetToOriginal: () => void;
}

function importSteps(d: Dataset): PipelineStep[] {
  const t = Date.now();
  return [
    {
      id: crypto.randomUUID(),
      kind: "import",
      title: "Import dataset",
      purpose: "Parse and ingest the raw file into memory.",
      algorithm: "Papaparse (CSV) / SheetJS (XLSX) streaming parser",
      rowsAffected: d.rows.length,
      columnsAffected: d.columns.length,
      memoryBytes: d.profile.memoryBytes,
      executionMs: 0,
      code: `const dataset = await parseFile(file);`,
      after: { rows: d.rows.length, columns: d.columns.length },
      createdAt: t,
    },
    {
      id: crypto.randomUUID(),
      kind: "understand",
      title: "Profile dataset",
      purpose: "Infer column types, compute missing/unique counts, duplicates and quality score.",
      algorithm: "Type inference · descriptive statistics · duplicate hashing",
      rowsAffected: d.rows.length,
      columnsAffected: d.columns.length,
      memoryBytes: d.profile.memoryBytes,
      executionMs: 0,
      code: `const profile = buildProfile(rows, columns);`,
      after: { rows: d.rows.length, columns: d.columns.length },
      createdAt: t,
    },
  ];
}

export const useDatasetStore = create<DatasetState>((set, get) => ({
  dataset: null,
  original: null,
  pipeline: [],
  history: [],
  future: [],
  setDataset: (d, initial) =>
    set((state) => ({
      dataset: d,
      original: initial ? d : (state.original ?? d),
      pipeline: initial ? importSteps(d) : state.pipeline,
      history: initial ? [] : state.history,
      future: initial ? [] : state.future,
    })),
  clear: () => set({ dataset: null, original: null, pipeline: [], history: [], future: [] }),
  applyStep: ({ dataset, step }) =>
    set((state) => {
      if (!state.dataset) return state;
      return {
        history: [...state.history, { dataset: state.dataset, pipeline: state.pipeline }],
        future: [],
        dataset,
        pipeline: [...state.pipeline, step],
      };
    }),
  undo: () => {
    const s = get();
    const prev = s.history[s.history.length - 1];
    if (!prev || !s.dataset) return;
    set({
      history: s.history.slice(0, -1),
      future: [{ dataset: s.dataset, pipeline: s.pipeline }, ...s.future],
      dataset: prev.dataset,
      pipeline: prev.pipeline,
    });
  },
  redo: () => {
    const s = get();
    const nxt = s.future[0];
    if (!nxt || !s.dataset) return;
    set({
      history: [...s.history, { dataset: s.dataset, pipeline: s.pipeline }],
      future: s.future.slice(1),
      dataset: nxt.dataset,
      pipeline: nxt.pipeline,
    });
  },
  resetToOriginal: () => {
    const s = get();
    if (!s.original) return;
    set({
      dataset: s.original,
      pipeline: importSteps(s.original),
      history: [],
      future: [],
    });
  },
}));
