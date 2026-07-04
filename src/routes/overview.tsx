import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Rows3,
  Columns3,
  HardDrive,
  AlertTriangle,
  Copy,
  Hash,
  Tag,
  ToggleRight,
  Calendar,
  Type,
  Table2,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { QualityRing } from "@/components/dashboard/quality-ring";
import { Button } from "@/components/ui/button";
import { useDatasetStore } from "@/store/dataset-store";
import { formatBytes, formatNumber } from "@/lib/profile";
import type { ColumnProfile } from "@/lib/types";

export const Route = createFileRoute("/overview")({
  head: () => ({
    meta: [
      { title: "Dataset Overview — CleanFlow" },
      {
        name: "description",
        content:
          "See rows, columns, memory, missing values, duplicates and column types at a glance.",
      },
    ],
  }),
  component: OverviewPage,
});

const TYPE_META: Record<ColumnProfile["type"], { icon: typeof Hash; tone: string; label: string }> =
  {
    numeric: { icon: Hash, tone: "bg-primary/10 text-primary", label: "Numeric" },
    categorical: {
      icon: Tag,
      tone: "bg-accent/10 text-accent",
      label: "Categorical",
    },
    boolean: {
      icon: ToggleRight,
      tone: "bg-info/10 text-info",
      label: "Boolean",
    },
    datetime: {
      icon: Calendar,
      tone: "bg-warning/10 text-warning",
      label: "Datetime",
    },
    text: { icon: Type, tone: "bg-muted text-muted-foreground", label: "Text" },
  };

function OverviewPage() {
  const dataset = useDatasetStore((s) => s.dataset);

  if (!dataset) return <EmptyState />;

  const p = dataset.profile;

  return (
    <div className="px-4 lg:px-8 py-8 max-w-[1400px] mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Dataset overview
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {dataset.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ingested {new Date(dataset.createdAt).toLocaleString()} · Entire dataset processed in
            memory.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/preview">
            <Button variant="outline">
              <Table2 className="w-4 h-4 mr-2" />
              Preview data
            </Button>
          </Link>
          <Link to="/clean">
            <Button className="bg-gradient-primary text-primary-foreground border-0 shadow-glow-soft">
              <Sparkles className="w-4 h-4 mr-2" />
              Open cleaning studio
            </Button>
          </Link>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Rows"
          value={formatNumber(p.rows)}
          icon={Rows3}
          tone="primary"
          delay={0.02}
        />
        <StatCard
          label="Columns"
          value={formatNumber(p.columns)}
          icon={Columns3}
          tone="accent"
          delay={0.04}
        />
        <StatCard
          label="Memory"
          value={formatBytes(p.memoryBytes)}
          icon={HardDrive}
          tone="info"
          delay={0.06}
        />
        <StatCard
          label="Missing"
          value={formatNumber(p.missingTotal)}
          hint={`${((p.missingTotal / (p.rows * p.columns || 1)) * 100).toFixed(2)}% of cells`}
          icon={AlertTriangle}
          tone="warning"
          delay={0.08}
        />
        <StatCard
          label="Duplicates"
          value={formatNumber(p.duplicateRows)}
          hint={`${((p.duplicateRows / (p.rows || 1)) * 100).toFixed(2)}% of rows`}
          icon={Copy}
          tone="neutral"
          delay={0.1}
        />
        <StatCard
          label="Quality"
          value={`${p.qualityScore}`}
          hint="of 100"
          icon={Sparkles}
          tone="success"
          delay={0.12}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-1 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-6 shadow-elegant"
        >
          <QualityRing score={p.qualityScore} />
          <div className="mt-6 space-y-2.5">
            <QualityBar
              label="Completeness"
              value={100 - (p.missingTotal / (p.rows * p.columns || 1)) * 100}
            />
            <QualityBar label="Uniqueness" value={100 - (p.duplicateRows / (p.rows || 1)) * 100} />
            <QualityBar
              label="Typed columns"
              value={p.columns === 0 ? 100 : ((p.columns - p.textCols) / p.columns) * 100}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="lg:col-span-2 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-6 shadow-elegant"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Column types</h3>
              <p className="text-sm text-muted-foreground">
                Types were inferred automatically from cell values.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <TypeTile
              icon={Hash}
              label="Numeric"
              count={p.numericCols}
              tone="bg-primary/10 text-primary"
            />
            <TypeTile
              icon={Tag}
              label="Categorical"
              count={p.categoricalCols}
              tone="bg-accent/10 text-accent"
            />
            <TypeTile
              icon={ToggleRight}
              label="Boolean"
              count={p.booleanCols}
              tone="bg-info/10 text-info"
            />
            <TypeTile
              icon={Calendar}
              label="Datetime"
              count={p.datetimeCols}
              tone="bg-warning/10 text-warning"
            />
            <TypeTile
              icon={Type}
              label="Text"
              count={p.textCols}
              tone="bg-muted text-muted-foreground"
            />
          </div>
        </motion.div>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md shadow-elegant overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-border/70 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold">Column profiles</h3>
            <p className="text-sm text-muted-foreground">
              {p.columns} columns · sorted by column order.
            </p>
          </div>
        </div>
        <div className="overflow-auto max-h-[520px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-secondary/80 backdrop-blur">
              <tr className="text-left">
                <Th>Column</Th>
                <Th>Type</Th>
                <Th className="text-right">Missing</Th>
                <Th className="text-right">Unique</Th>
                <Th className="text-right">Min</Th>
                <Th className="text-right">Max</Th>
                <Th className="text-right">Mean</Th>
              </tr>
            </thead>
            <tbody>
              {p.columnProfiles.map((c) => {
                const meta = TYPE_META[c.type];
                const Icon = meta.icon;
                return (
                  <tr
                    key={c.name}
                    className="border-t border-border/50 hover:bg-primary/5 transition-colors"
                  >
                    <td className="px-6 py-2.5 font-medium">{c.name}</td>
                    <td className="px-6 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium ${meta.tone}`}
                      >
                        <Icon className="w-3 h-3" />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-6 py-2.5 text-right tabular-nums">
                      {formatNumber(c.missing)}{" "}
                      <span className="text-muted-foreground">({c.missingPct.toFixed(1)}%)</span>
                    </td>
                    <td className="px-6 py-2.5 text-right tabular-nums">
                      {formatNumber(c.unique)}
                    </td>
                    <td className="px-6 py-2.5 text-right tabular-nums text-muted-foreground">
                      {formatStat(c.min)}
                    </td>
                    <td className="px-6 py-2.5 text-right tabular-nums text-muted-foreground">
                      {formatStat(c.max)}
                    </td>
                    <td className="px-6 py-2.5 text-right tabular-nums text-muted-foreground">
                      {c.mean !== undefined ? c.mean.toFixed(3) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
}

function formatStat(v: number | string | undefined) {
  if (v === undefined) return "—";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return String(v);
    return Math.abs(v) >= 1000
      ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)
      : v.toFixed(3).replace(/\.?0+$/, "");
  }
  const s = String(v);
  return s.length > 22 ? s.slice(0, 19) + "…" : s;
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={`px-6 py-2.5 font-medium text-[11.5px] uppercase tracking-wider text-muted-foreground ${className}`}
    >
      {children}
    </th>
  );
}

function QualityBar({ label, value }: { label: string; value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{v.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${v}%` }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
          className="h-full bg-gradient-primary"
        />
      </div>
    </div>
  );
}

function TypeTile({
  icon: Icon,
  label,
  count,
  tone,
}: {
  icon: typeof Hash;
  label: string;
  count: number;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-3.5 card-hover">
      <div className={`w-8 h-8 rounded-lg grid place-items-center mb-2 ${tone}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="font-display text-xl font-semibold">{count}</div>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
