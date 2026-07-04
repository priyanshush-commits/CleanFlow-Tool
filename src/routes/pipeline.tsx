import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Import,
  Search,
  Sparkles,
  Wand2,
  Link as LinkIcon,
  Calculator,
  Gauge,
  BarChart3,
  LayoutDashboard,
  Lightbulb,
  Workflow,
} from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { useDatasetStore } from "@/store/dataset-store";
import { formatBytes, formatNumber } from "@/lib/profile";

export const Route = createFileRoute("/pipeline")({
  head: () => ({
    meta: [
      { title: "Pipeline Explorer — CleanFlow" },
      {
        name: "description",
        content:
          "Trace every transformation applied to your dataset with rows affected, memory and generated code.",
      },
    ],
  }),
  component: PipelinePage,
});

const KIND_META: Record<string, { icon: typeof Import; tone: string; label: string }> = {
  import: { icon: Import, tone: "bg-primary/10 text-primary", label: "Import" },
  understand: {
    icon: Search,
    tone: "bg-info/10 text-info",
    label: "Understanding",
  },
  clean: {
    icon: Sparkles,
    tone: "bg-accent/10 text-accent",
    label: "Cleaning",
  },
  transform: {
    tone: "bg-warning/10 text-warning",
    icon: Wand2,
    label: "Transformation",
  },
  relationships: {
    icon: LinkIcon,
    tone: "bg-primary/10 text-primary",
    label: "Relationships",
  },
  measures: {
    icon: Calculator,
    tone: "bg-accent/10 text-accent",
    label: "Measures",
  },
  kpis: { icon: Gauge, tone: "bg-success/10 text-success", label: "KPIs" },
  charts: {
    icon: BarChart3,
    tone: "bg-info/10 text-info",
    label: "Charts",
  },
  dashboard: {
    icon: LayoutDashboard,
    tone: "bg-primary/10 text-primary",
    label: "Dashboard",
  },
  insights: {
    icon: Lightbulb,
    tone: "bg-warning/10 text-warning",
    label: "Insights",
  },
};

function PipelinePage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const pipeline = useDatasetStore((s) => s.pipeline);

  if (!dataset)
    return (
      <EmptyState
        icon={Workflow}
        title="Pipeline Explorer"
        body="Every ingestion, cleaning and transformation step will be recorded here with its algorithm, cost and generated code."
      />
    );

  return (
    <div className="px-4 lg:px-8 py-8 max-w-4xl mx-auto space-y-8">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Pipeline explorer
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
          Transformation trail
        </h1>
        <p className="mt-2 text-muted-foreground">
          Full lineage of every operation applied to{" "}
          <span className="font-medium text-foreground">{dataset.name}</span>.
        </p>
      </div>

      <div className="relative pl-6">
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-primary/70 via-accent/40 to-transparent" />
        <div className="space-y-4">
          {pipeline.map((step, i) => {
            const meta = KIND_META[step.kind];
            const Icon = meta.icon;
            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="relative"
              >
                <div
                  className={`absolute -left-6 top-3 w-6 h-6 rounded-full grid place-items-center ${meta.tone} border-2 border-background`}
                >
                  <Icon className="w-3 h-3" />
                </div>
                <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-5 card-hover">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10.5px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-md ${meta.tone}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-xs text-muted-foreground">Step {i + 1}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-semibold">{step.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{step.purpose}</p>
                    </div>
                    <div className="text-right text-[11px] text-muted-foreground shrink-0">
                      <div>{new Date(step.createdAt).toLocaleTimeString()}</div>
                      <div>{step.executionMs} ms</div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <MiniStat label="Rows affected" value={formatNumber(step.rowsAffected)} />
                    <MiniStat label="Columns" value={formatNumber(step.columnsAffected)} />
                    <MiniStat label="Memory" value={formatBytes(step.memoryBytes)} />
                    <MiniStat label="Algorithm" value={step.algorithm} truncate />
                  </div>

                  <pre className="mt-4 rounded-lg bg-secondary/60 border border-border/60 p-3.5 text-[12px] font-mono overflow-x-auto text-foreground/85">
                    {step.code}
                  </pre>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  truncate,
}: {
  label: string;
  value: string;
  truncate?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/50 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div
        className={`text-sm font-medium mt-0.5 ${truncate ? "truncate" : ""}`}
        title={truncate ? value : undefined}
      >
        {value}
      </div>
    </div>
  );
}
