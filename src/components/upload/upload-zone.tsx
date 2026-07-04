import { motion } from "framer-motion";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate } from "@tanstack/react-router";
import {
  UploadCloud,
  FileSpreadsheet,
  FileText,
  Loader2,
  Shield,
  Zap,
  Sparkles,
  X,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { parseFile, validateFile } from "@/lib/parse";
import { useDatasetStore } from "@/store/dataset-store";
import { formatBytes } from "@/lib/profile";
import { cn } from "@/lib/utils";

interface UploadState {
  status: "idle" | "parsing" | "error";
  file?: File;
  pct: number;
  phase: string;
  error?: string;
}

export function UploadZone() {
  const [state, setState] = useState<UploadState>({
    status: "idle",
    pct: 0,
    phase: "",
  });
  const setDataset = useDatasetStore((s) => s.setDataset);
  const navigate = useNavigate();

  const handleFile = useCallback(
    async (file: File) => {
      const err = validateFile(file);
      if (err) {
        setState({ status: "error", pct: 0, phase: "", error: err, file });
        return;
      }
      setState({ status: "parsing", pct: 3, phase: "Reading file…", file });
      try {
        const ds = await parseFile(file, (p) => {
          const phase =
            p.phase === "reading"
              ? "Reading file…"
              : p.phase === "parsing"
                ? "Parsing rows…"
                : p.phase === "profiling"
                  ? "Profiling dataset…"
                  : "Complete";
          setState((s) => ({ ...s, pct: p.pct, phase }));
        });
        setDataset(ds, true);
        setTimeout(() => navigate({ to: "/overview" }), 350);
      } catch (e) {
        setState({
          status: "error",
          pct: 0,
          phase: "",
          error: e instanceof Error ? e.message : "Failed to parse file",
          file,
        });
      }
    },
    [navigate, setDataset],
  );

  const onDrop = useCallback(
    (accepted: File[]) => {
      const file = accepted[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "text/csv": [".csv", ".tsv", ".txt"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
    disabled: state.status === "parsing",
  });

  const busy = state.status === "parsing";
  const err = state.status === "error";

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={cn(
          "relative rounded-3xl border-2 border-dashed p-10 md:p-14 text-center cursor-pointer transition-all",
          "bg-card/70 backdrop-blur-xl",
          isDragActive && !isDragReject && "border-primary bg-primary/5 shadow-glow scale-[1.01]",
          isDragReject && "border-destructive bg-destructive/5",
          !isDragActive &&
            !isDragReject &&
            "border-border hover:border-primary/50 hover:shadow-glow-soft",
          busy && "cursor-progress",
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-5">
          <motion.div
            animate={{
              y: isDragActive ? -6 : 0,
              rotate: isDragActive ? [-2, 2, -2] : 0,
            }}
            transition={{ duration: isDragActive ? 0.6 : 0.2, repeat: isDragActive ? Infinity : 0 }}
            className="relative"
          >
            <div className="w-20 h-20 rounded-2xl bg-gradient-primary grid place-items-center shadow-glow">
              {busy ? (
                <Loader2 className="w-9 h-9 text-primary-foreground animate-spin" />
              ) : (
                <UploadCloud className="w-9 h-9 text-primary-foreground" strokeWidth={1.8} />
              )}
            </div>
            <div className="absolute -inset-2 rounded-3xl bg-gradient-primary opacity-25 blur-2xl -z-10" />
          </motion.div>

          <div>
            <h3 className="font-display text-2xl font-semibold tracking-tight">
              {busy
                ? state.phase
                : isDragActive
                  ? "Drop your file to begin"
                  : "Drop a dataset, or click to browse"}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
              CSV, TSV, XLSX and XLS up to 200MB. Files are processed entirely in your browser —
              nothing leaves your device.
            </p>
          </div>

          {!busy && (
            <div className="flex flex-wrap justify-center gap-2.5 mt-1">
              <FormatPill icon={FileText} label="CSV / TSV" />
              <FormatPill icon={FileSpreadsheet} label="XLSX / XLS" />
            </div>
          )}

          {busy && state.file && (
            <div className="w-full max-w-md">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="truncate font-medium" title={state.file.name}>
                  {state.file.name}
                </span>
                <span className="text-muted-foreground shrink-0 ml-3">
                  {formatBytes(state.file.size)}
                </span>
              </div>
              <Progress value={state.pct} className="h-2" />
              <p className="mt-2 text-xs text-muted-foreground">
                {state.pct}% · {state.phase}
              </p>
            </div>
          )}
        </div>
      </div>

      {err && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-start gap-3 p-4 rounded-xl border border-destructive/30 bg-destructive/5"
        >
          <X className="w-4 h-4 text-destructive mt-0.5" />
          <div className="flex-1 text-sm">
            <p className="font-medium text-destructive">Upload failed</p>
            <p className="text-muted-foreground mt-0.5">{state.error}</p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setState({ status: "idle", pct: 0, phase: "" })}
          >
            Dismiss
          </Button>
        </motion.div>
      )}

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FeatureCard
          icon={Shield}
          title="Private by design"
          body="All processing happens in your browser. No uploads, no servers."
        />
        <FeatureCard
          icon={Zap}
          title="Streaming parser"
          body="Chunked ingestion keeps memory bounded on massive files."
        />
        <FeatureCard
          icon={Sparkles}
          title="Instant profiling"
          body="Types, missing values, duplicates and quality score in seconds."
        />
      </div>
    </div>
  );
}

function FormatPill({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium">
      <Icon className="w-3.5 h-3.5 text-primary" />
      {label}
    </span>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 backdrop-blur-md p-4 card-hover">
      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary grid place-items-center mb-3">
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
