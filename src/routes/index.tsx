import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { UploadZone } from "@/components/upload/upload-zone";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Upload — CleanFlow Data Studio" },
      {
        name: "description",
        content:
          "Drop a CSV or Excel file to start profiling, cleaning and visualizing your data privately in the browser.",
      },
    ],
  }),
  component: UploadPage,
});

function UploadPage() {
  return (
    <div className="px-4 lg:px-8 py-10 lg:py-14 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center mb-10"
      >
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
          Data Studio · v1.0
        </span>
        <h1 className="mt-4 font-display text-4xl md:text-5xl font-semibold tracking-tight">
          Clean, profile and understand <span className="text-gradient-primary">any dataset</span>
          <br className="hidden md:block" />
          in seconds.
        </h1>
        <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
          A private, in-browser data studio for CSV and Excel files. From raw upload to
          executive-ready dashboards and PDF reports — without a single upload to a server.
        </p>
      </motion.div>

      <UploadZone />
    </div>
  );
}
