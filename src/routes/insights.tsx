import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, Lightbulb, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { useDatasetStore } from "@/store/dataset-store";
import { generateInsights, type Insight } from "@/lib/insights";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Insights — CleanFlow" },
      {
        name: "description",
        content:
          "Automated observations, quality flags, correlations and cleaning recommendations.",
      },
    ],
  }),
  component: InsightsPage,
});

const META: Record<Insight["kind"], { icon: typeof Info; tone: string; label: string }> = {
  positive: {
    icon: CheckCircle2,
    tone: "bg-success/10 text-success border-success/30",
    label: "Positive",
  },
  warning: {
    icon: AlertTriangle,
    tone: "bg-warning/10 text-warning border-warning/30",
    label: "Warning",
  },
  critical: {
    icon: AlertOctagon,
    tone: "bg-destructive/10 text-destructive border-destructive/30",
    label: "Critical",
  },
  info: { icon: Info, tone: "bg-info/10 text-info border-info/30", label: "Info" },
  suggestion: {
    icon: Lightbulb,
    tone: "bg-primary/10 text-primary border-primary/30",
    label: "Recommendation",
  },
};

function InsightsPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  if (!dataset)
    return (
      <EmptyState
        icon={Sparkles}
        title="Insights"
        body="Upload a dataset to generate an executive summary, quality flags, correlation highlights and recommendations."
      />
    );

  const insights = generateInsights(dataset);

  return (
    <div className="px-4 lg:px-8 py-8 max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Insights
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
          Automated observations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Statistical analysis of {dataset.profile.rows.toLocaleString()} rows across{" "}
          {dataset.profile.columns} columns.
        </p>
      </motion.div>

      <div className="space-y-3">
        {insights.map((i, idx) => {
          const meta = META[i.kind];
          const Icon = meta.icon;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`flex items-start gap-3 rounded-2xl border p-4 backdrop-blur-md bg-card/70 ${meta.tone}`}
            >
              <div className="mt-0.5 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-widest opacity-80">
                    {meta.label}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold mt-0.5 text-foreground">
                  {i.title}
                </h3>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{i.body}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
