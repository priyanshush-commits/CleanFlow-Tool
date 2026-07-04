import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Database, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title = "No dataset loaded yet",
  body = "Upload a CSV or Excel file to unlock overview, cleaning, dashboards and reports.",
  icon: Icon = Database,
  cta = true,
}: {
  title?: string;
  body?: string;
  icon?: LucideIcon;
  cta?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-lg text-center py-16 px-6"
    >
      <div className="relative inline-flex mb-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-primary grid place-items-center shadow-glow-soft">
          <Icon className="w-7 h-7 text-primary-foreground" strokeWidth={1.8} />
        </div>
        <div className="absolute -inset-2 rounded-3xl bg-gradient-primary opacity-30 blur-2xl -z-10" />
      </div>
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
      {cta && (
        <Link to="/" className="inline-block mt-6">
          <Button className="bg-gradient-primary text-primary-foreground border-0 shadow-glow-soft">
            <Upload className="w-4 h-4 mr-2" />
            Upload dataset
          </Button>
        </Link>
      )}
    </motion.div>
  );
}
