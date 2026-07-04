import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Search, Sun, Moon, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";
import { useDatasetStore } from "@/store/dataset-store";
import { formatNumber } from "@/lib/profile";

const CRUMBS: Record<string, string> = {
  "/": "Upload",
  "/overview": "Dataset Overview",
  "/preview": "Data Preview",
  "/clean": "Cleaning Studio",
  "/charts": "Charts",
  "/dashboard": "Analytics Dashboard",
  "/insights": "Insights",
  "/pipeline": "Pipeline Explorer",
  "/report": "Reports & Downloads",
};

export function Navbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const dataset = useDatasetStore((s) => s.dataset);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [dark]);

  const title = CRUMBS[pathname] ?? "CleanFlow";

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border/70 bg-background/70 backdrop-blur-xl">
      <div className="h-full px-4 lg:px-8 flex items-center gap-4">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-[280px]">
            <SheetHeader className="sr-only">
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <div className="flex h-full">
              <Sidebar />
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex flex-col leading-tight">
          <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            CleanFlow
          </span>
          <h1 className="font-display text-[15px] font-semibold tracking-tight">{title}</h1>
        </div>

        <div className="hidden md:flex flex-1 max-w-md ml-6">
          <div className="w-full relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search columns, steps, insights…"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-secondary/60 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary/40 transition"
            />
          </div>
        </div>

        <div className="flex-1 md:hidden" />

        <div className="flex items-center gap-2">
          {dataset && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-card text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-success" />
              <span className="text-muted-foreground">Quality</span>
              <span className="text-foreground">{dataset.profile.qualityScore}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {formatNumber(dataset.profile.rows)} rows
              </span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDark((v) => !v)}
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </Button>
          <Link to="/report">
            <Button
              size="sm"
              className="bg-gradient-primary text-primary-foreground hover:opacity-95 shadow-glow-soft border-0"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Generate report
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
