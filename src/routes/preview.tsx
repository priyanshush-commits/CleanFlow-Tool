import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { DataTable } from "@/components/preview/data-table";
import { useDatasetStore } from "@/store/dataset-store";
import { formatNumber } from "@/lib/profile";

export const Route = createFileRoute("/preview")({
  head: () => ({
    meta: [
      { title: "Data Preview — CleanFlow" },
      {
        name: "description",
        content: "Interactive preview of the first 100 rows with sorting, filtering and search.",
      },
    ],
  }),
  component: PreviewPage,
});

function PreviewPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  if (!dataset) return <EmptyState />;

  return (
    <div className="px-4 lg:px-8 py-8 max-w-[1600px] mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Data preview
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{dataset.name}</h1>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex items-start gap-3 rounded-xl border border-info/25 bg-info/5 px-4 py-3"
      >
        <Info className="w-4 h-4 text-info mt-0.5 shrink-0" />
        <p className="text-sm">
          Full dataset available — all{" "}
          <span className="font-semibold text-foreground">
            {formatNumber(dataset.profile.rows)}
          </span>{" "}
          rows and <span className="font-semibold text-foreground">{dataset.profile.columns}</span>{" "}
          columns are rendered with row virtualization for smooth scrolling.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <DataTable columns={dataset.columns} rows={dataset.rows} totalRows={dataset.profile.rows} />
      </motion.div>
    </div>
  );
}
