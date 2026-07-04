import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  Sparkles,
  Copy,
  Target,
  Trash2,
  Wand2,
  Undo2,
  Redo2,
  RotateCcw,
  Edit3,
  Scale,
  Droplets,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { useDatasetStore } from "@/store/dataset-store";
import {
  dropColumn,
  dropMissing,
  fillMissing,
  removeDuplicates,
  removeOutliers,
  renameColumn,
  scaleColumn,
  type FillStrategy,
} from "@/lib/clean";
import { formatNumber } from "@/lib/profile";

export const Route = createFileRoute("/clean")({
  head: () => ({
    meta: [
      { title: "Cleaning Studio — CleanFlow" },
      {
        name: "description",
        content:
          "Impute missing values, remove duplicates and outliers, drop/rename columns, and scale numeric features.",
      },
    ],
  }),
  component: CleanPage,
});

function CleanPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const applyStep = useDatasetStore((s) => s.applyStep);
  const undo = useDatasetStore((s) => s.undo);
  const redo = useDatasetStore((s) => s.redo);
  const reset = useDatasetStore((s) => s.resetToOriginal);
  const historyLen = useDatasetStore((s) => s.history.length);
  const futureLen = useDatasetStore((s) => s.future.length);

  const [strategy, setStrategy] = useState<FillStrategy>("mean");
  const [fillCol, setFillCol] = useState<string>("");
  const [outlierCol, setOutlierCol] = useState<string>("");
  const [outlierMethod, setOutlierMethod] = useState<"iqr" | "z">("iqr");
  const [dropCol, setDropCol] = useState<string>("");
  const [renameFrom, setRenameFrom] = useState<string>("");
  const [renameTo, setRenameTo] = useState<string>("");
  const [scaleCol, setScaleCol] = useState<string>("");
  const [scaleMethod, setScaleMethod] = useState<"minmax" | "zscore">("zscore");

  if (!dataset)
    return (
      <EmptyState
        icon={Sparkles}
        title="Cleaning Studio"
        body="Upload a dataset to access missing-value handling, outlier detection, encoding, scaling and transformations."
      />
    );

  const numericCols = dataset.profile.columnProfiles
    .filter((c) => c.type === "numeric")
    .map((c) => c.name);

  const run = <T,>(
    fn: () =>
      | { dataset: import("@/lib/types").Dataset; step: import("@/lib/types").PipelineStep }
      | undefined,
    label: string,
  ) => {
    const r = fn();
    if (!r) return;
    applyStep(r);
    toast.success(`${label} · ${formatNumber(r.step.rowsAffected)} rows affected`);
  };

  return (
    <div className="px-4 lg:px-8 py-8 max-w-6xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Cleaning Studio
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {dataset.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatNumber(dataset.rows.length)} rows · {dataset.columns.length} columns · quality{" "}
            {dataset.profile.qualityScore}/100
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => undo()} disabled={!historyLen}>
            <Undo2 className="w-3.5 h-3.5 mr-1.5" /> Undo
          </Button>
          <Button variant="outline" size="sm" onClick={() => redo()} disabled={!futureLen}>
            <Redo2 className="w-3.5 h-3.5 mr-1.5" /> Redo
          </Button>
          <Button variant="outline" size="sm" onClick={() => reset()}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset
          </Button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Missing values */}
        <Section icon={Droplets} title="Missing values" tone="warning">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldSelect
              label="Column"
              value={fillCol}
              onChange={setFillCol}
              options={dataset.columns}
            />
            <FieldSelect
              label="Strategy"
              value={strategy}
              onChange={(v) => setStrategy(v as FillStrategy)}
              options={["mean", "median", "mode", "zero", "ffill", "bfill"]}
            />
            <div className="flex items-end">
              <Button
                className="w-full"
                onClick={() =>
                  fillCol &&
                  run(
                    () => fillMissing(dataset, fillCol, strategy),
                    `Filled "${fillCol}" (${strategy})`,
                  )
                }
                disabled={!fillCol}
              >
                <Wand2 className="w-4 h-4 mr-2" /> Fill
              </Button>
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={() =>
              run(() => dropMissing(dataset, null), "Dropped rows with any missing values")
            }
          >
            <Trash2 className="w-4 h-4 mr-2" /> Drop rows containing any missing value
          </Button>
        </Section>

        {/* Duplicates */}
        <Section icon={Copy} title="Duplicate rows" tone="neutral">
          <p className="text-sm text-muted-foreground">
            {formatNumber(dataset.profile.duplicateRows)} exact duplicate rows detected.
          </p>
          <Button
            className="mt-3 w-full"
            onClick={() => run(() => removeDuplicates(dataset), "Removed duplicates")}
            disabled={dataset.profile.duplicateRows === 0}
          >
            <Trash2 className="w-4 h-4 mr-2" /> Remove exact duplicates
          </Button>
        </Section>

        {/* Outliers */}
        <Section icon={Target} title="Outliers" tone="warning">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldSelect
              label="Numeric column"
              value={outlierCol}
              onChange={setOutlierCol}
              options={numericCols}
            />
            <FieldSelect
              label="Method"
              value={outlierMethod}
              onChange={(v) => setOutlierMethod(v as "iqr" | "z")}
              options={["iqr", "z"]}
            />
            <div className="flex items-end">
              <Button
                className="w-full"
                onClick={() =>
                  outlierCol &&
                  run(
                    () => removeOutliers(dataset, outlierCol, outlierMethod),
                    `Removed outliers in "${outlierCol}"`,
                  )
                }
                disabled={!outlierCol}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </Button>
            </div>
          </div>
        </Section>

        {/* Drop column */}
        <Section icon={Trash2} title="Drop column" tone="neutral">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <FieldSelect
                label="Column"
                value={dropCol}
                onChange={setDropCol}
                options={dataset.columns}
              />
            </div>
            <div className="flex items-end">
              <Button
                className="w-full"
                variant="destructive"
                onClick={() =>
                  dropCol && run(() => dropColumn(dataset, dropCol), `Dropped "${dropCol}"`)
                }
                disabled={!dropCol}
              >
                Drop
              </Button>
            </div>
          </div>
        </Section>

        {/* Rename */}
        <Section icon={Edit3} title="Rename column" tone="info">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldSelect
              label="From"
              value={renameFrom}
              onChange={setRenameFrom}
              options={dataset.columns}
            />
            <label className="text-sm">
              <span className="block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
                To
              </span>
              <input
                value={renameTo}
                onChange={(e) => setRenameTo(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
                placeholder="new_name"
              />
            </label>
            <div className="flex items-end">
              <Button
                className="w-full"
                onClick={() =>
                  renameFrom &&
                  renameTo &&
                  run(
                    () => renameColumn(dataset, renameFrom, renameTo),
                    `Renamed "${renameFrom}" → "${renameTo}"`,
                  )
                }
                disabled={!renameFrom || !renameTo}
              >
                Rename
              </Button>
            </div>
          </div>
        </Section>

        {/* Scale */}
        <Section icon={Scale} title="Scale numeric column" tone="primary">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldSelect
              label="Column"
              value={scaleCol}
              onChange={setScaleCol}
              options={numericCols}
            />
            <FieldSelect
              label="Method"
              value={scaleMethod}
              onChange={(v) => setScaleMethod(v as "minmax" | "zscore")}
              options={["minmax", "zscore"]}
            />
            <div className="flex items-end">
              <Button
                className="w-full"
                onClick={() =>
                  scaleCol &&
                  run(
                    () => scaleColumn(dataset, scaleCol, scaleMethod),
                    `Scaled "${scaleCol}" (${scaleMethod})`,
                  )
                }
                disabled={!scaleCol}
              >
                Apply
              </Button>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: typeof Sparkles;
  title: string;
  tone: "primary" | "accent" | "info" | "warning" | "success" | "neutral";
  children: React.ReactNode;
}) {
  const toneMap = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/10 text-accent",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning",
    success: "bg-success/10 text-success",
    neutral: "bg-muted text-muted-foreground",
  };
  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-9 h-9 rounded-xl grid place-items-center ${toneMap[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-display text-lg font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function FieldSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="text-sm">
      <span className="block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
      >
        <option value="">— choose —</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
