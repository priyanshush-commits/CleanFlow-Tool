import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { FileBarChart, FileText, FileSpreadsheet, FileJson, Download } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { useDatasetStore } from "@/store/dataset-store";
import { exportCSV, exportExcel, exportJSON, exportPDFReport } from "@/lib/export";
import { formatBytes, formatNumber } from "@/lib/profile";

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: "Reports & Downloads — CleanFlow" },
      {
        name: "description",
        content:
          "Generate branded PDF reports and download the cleaned dataset as CSV, Excel or JSON.",
      },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const pipeline = useDatasetStore((s) => s.pipeline);

  if (!dataset)
    return (
      <EmptyState
        icon={FileBarChart}
        title="Reports & Downloads"
        body="Once a dataset is loaded and cleaned, generate a professional PDF or export the data as CSV, Excel or JSON."
      />
    );

  const wrap = (fn: () => void, label: string) => () => {
    try {
      fn();
      toast.success(`${label} generated`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    }
  };

  return (
    <div className="px-4 lg:px-8 py-8 max-w-5xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Reports & downloads
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
          Deliver the cleaned dataset
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatNumber(dataset.rows.length)} rows · {dataset.columns.length} columns ·{" "}
          {formatBytes(dataset.profile.memoryBytes)} · quality {dataset.profile.qualityScore}/100
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card
          icon={FileBarChart}
          title="PDF report"
          body="Branded cover, executive summary, column profiles, insights and the full transformation pipeline."
          tone="primary"
          action={
            <Button
              className="w-full bg-gradient-primary text-primary-foreground border-0 shadow-glow-soft"
              onClick={wrap(() => exportPDFReport(dataset, pipeline), "PDF report")}
            >
              <Download className="w-4 h-4 mr-2" /> Generate PDF
            </Button>
          }
        />
        <Card
          icon={FileSpreadsheet}
          title="Excel workbook"
          body="Two-sheet .xlsx with the cleaned data and the column profile summary."
          tone="success"
          action={
            <Button
              variant="outline"
              className="w-full"
              onClick={wrap(() => exportExcel(dataset), "Excel workbook")}
            >
              <Download className="w-4 h-4 mr-2" /> Download .xlsx
            </Button>
          }
        />
        <Card
          icon={FileText}
          title="CSV export"
          body="RFC-4180 compliant CSV of the current cleaned dataset."
          tone="info"
          action={
            <Button
              variant="outline"
              className="w-full"
              onClick={wrap(() => exportCSV(dataset), "CSV")}
            >
              <Download className="w-4 h-4 mr-2" /> Download .csv
            </Button>
          }
        />
        <Card
          icon={FileJson}
          title="JSON export"
          body="Pretty-printed JSON array — perfect for APIs and downstream pipelines."
          tone="accent"
          action={
            <Button
              variant="outline"
              className="w-full"
              onClick={wrap(() => exportJSON(dataset), "JSON")}
            >
              <Download className="w-4 h-4 mr-2" /> Download .json
            </Button>
          }
        />
      </div>
    </div>
  );
}

function Card({
  icon: Icon,
  title,
  body,
  action,
  tone,
}: {
  icon: typeof FileBarChart;
  title: string;
  body: string;
  action: React.ReactNode;
  tone: "primary" | "accent" | "info" | "success";
}) {
  const toneMap = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/10 text-accent",
    info: "bg-info/10 text-info",
    success: "bg-success/10 text-success",
  };
  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-6 flex flex-col">
      <div className={`w-11 h-11 rounded-xl grid place-items-center mb-4 ${toneMap[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground flex-1">{body}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}
