import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Upload,
  LayoutDashboard,
  Table2,
  Sparkles,
  Workflow,
  FileBarChart,
  Database,
  Github,
  BarChart3,
  Gauge,
  Lightbulb,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDatasetStore } from "@/store/dataset-store";
import { formatNumber } from "@/lib/profile";

const NAV: { to: string; label: string; icon: typeof Upload; end?: boolean }[] = [
  { to: "/", label: "Upload", icon: Upload, end: true },
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/preview", label: "Preview", icon: Table2 },
  { to: "/clean", label: "Cleaning Studio", icon: Sparkles },
  { to: "/charts", label: "Charts", icon: BarChart3 },
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/insights", label: "Insights", icon: Lightbulb },
  { to: "/pipeline", label: "Pipeline", icon: Workflow },
  { to: "/report", label: "Reports", icon: FileBarChart },
];

export function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const dataset = useDatasetStore((s) => s.dataset);

  return (
    <aside className="hidden lg:flex w-[260px] shrink-0 flex-col border-r border-border bg-sidebar/60 backdrop-blur-xl">
      <div className="px-6 pt-6 pb-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-primary grid place-items-center shadow-glow-soft">
              <Database className="w-4.5 h-4.5 text-primary-foreground" strokeWidth={2.4} />
            </div>
            <div className="absolute inset-0 rounded-xl bg-gradient-primary opacity-40 blur-lg -z-10 group-hover:opacity-70 transition-opacity" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display font-semibold text-[15px] tracking-tight">CleanFlow</span>
            <span className="text-[11px] text-muted-foreground -mt-0.5">Data Studio</span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        <p className="px-3 pt-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/80">
          Workspace
        </p>
        {NAV.map((item) => {
          const active = item.end ? pathname === item.to : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-sidebar-foreground/75 hover:text-sidebar-foreground hover:bg-sidebar-accent",
              )}
            >
              {active && (
                <motion.span
                  layoutId="side-active"
                  className="absolute inset-0 rounded-lg bg-primary/10 border border-primary/15"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="w-4 h-4 relative" strokeWidth={2.1} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border/70">
        {dataset ? (
          <div className="rounded-xl border border-border/70 bg-card/70 p-3.5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Active dataset
              </span>
            </div>
            <p className="text-sm font-medium truncate" title={dataset.name}>
              {dataset.name}
            </p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{formatNumber(dataset.profile.rows)} rows</span>
              <span>{dataset.profile.columns} cols</span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-3.5 text-center">
            <p className="text-[12px] text-muted-foreground">No dataset loaded</p>
          </div>
        )}
        <a
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center justify-center gap-2 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <Github className="w-3 h-3" /> View source
        </a>
      </div>
    </aside>
  );
}
