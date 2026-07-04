import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp, ArrowUpDown, Filter, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CellValue } from "@/lib/types";

interface Props {
  columns: string[];
  rows: Record<string, CellValue>[];
  totalRows: number;
}

const PAGE_SIZES = [50, 100, 250, 500, 1000, -1] as const;
type PageSize = (typeof PAGE_SIZES)[number];

const COL_WIDTH = 180;
const ROW_H = 36;
const NUM_COL_W = 60;

function fmt(v: CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 19).replace("T", " ");
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return String(v);
    return Math.abs(v) >= 1000 || Number.isInteger(v)
      ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(v)
      : v.toFixed(4).replace(/\.?0+$/, "");
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v);
}

function cmp(a: CellValue, b: CellValue): number {
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return String(a).localeCompare(String(b));
}

export function DataTable({ columns, rows, totalRows }: Props) {
  const [search, setSearch] = useState("");
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState<{ col: string; dir: "asc" | "desc" } | null>(null);
  const [pageSize, setPageSize] = useState<PageSize>(100);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const active = Object.entries(colFilters).filter(([, v]) => v.trim() !== "");
    let out = rows;
    if (q || active.length) {
      out = rows.filter((r) => {
        if (q) {
          let hit = false;
          for (const c of columns) {
            const v = r[c];
            if (v !== null && v !== undefined && String(v).toLowerCase().includes(q)) {
              hit = true;
              break;
            }
          }
          if (!hit) return false;
        }
        for (const [c, f] of active) {
          const v = r[c];
          const s = v === null || v === undefined ? "" : String(v).toLowerCase();
          if (!s.includes(f.toLowerCase())) return false;
        }
        return true;
      });
    }
    if (sort) {
      out = [...out].sort((a, b) => {
        const r = cmp(a[sort.col], b[sort.col]);
        return sort.dir === "asc" ? r : -r;
      });
    }
    return out;
  }, [rows, columns, search, colFilters, sort]);

  const effectivePageSize = pageSize === -1 ? filtered.length || 1 : pageSize;
  const pageCount = Math.max(1, Math.ceil(filtered.length / effectivePageSize));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * effectivePageSize;
  const end = Math.min(start + effectivePageSize, filtered.length);
  const pageRows = useMemo(() => filtered.slice(start, end), [filtered, start, end]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const virt = useVirtualizer({
    count: pageRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    overscan: 15,
  });

  const totalWidth = NUM_COL_W + columns.length * COL_WIDTH;
  const toggleSort = (col: string) =>
    setSort((s) =>
      s?.col === col ? (s.dir === "asc" ? { col, dir: "desc" } : null) : { col, dir: "asc" },
    );

  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md overflow-hidden shadow-elegant">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-border/70">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search all columns…"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </div>
        <button
          onClick={() => setShowFilters((s) => !s)}
          className={cn(
            "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm font-medium transition",
            showFilters
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-background hover:bg-secondary",
          )}
        >
          <Filter className="w-3.5 h-3.5" />
          Column filters
        </button>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-1.5">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value) as PageSize);
                setPage(0);
              }}
              className="h-8 px-2 rounded-md border border-border bg-background text-xs font-semibold text-foreground"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s === -1 ? "All (virtualized)" : s}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border/70 text-[11.5px] text-muted-foreground bg-secondary/30">
        <div>
          Showing{" "}
          <span className="font-semibold text-foreground">
            {filtered.length ? start + 1 : 0}–{end}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-foreground">
            {new Intl.NumberFormat().format(filtered.length)}
          </span>
          {filtered.length !== rows.length && (
            <>
              {" "}
              filtered ·{" "}
              <span className="font-semibold text-foreground">
                {new Intl.NumberFormat().format(rows.length)}
              </span>{" "}
              total
            </>
          )}
          {" · "}
          <span className="font-semibold text-foreground">
            {new Intl.NumberFormat().format(totalRows)}
          </span>{" "}
          rows processed
        </div>
        <div>
          Page <span className="font-semibold text-foreground">{safePage + 1}</span> /{" "}
          <span className="font-semibold text-foreground">{pageCount}</span>
        </div>
      </div>

      <div ref={scrollRef} className="overflow-auto" style={{ maxHeight: 620 }}>
        <div style={{ width: totalWidth, position: "relative" }}>
          {/* Header */}
          <div
            className="sticky top-0 z-20 flex bg-secondary/95 backdrop-blur border-b border-border/70"
            style={{ width: totalWidth }}
          >
            <div
              className="shrink-0 sticky left-0 z-30 bg-secondary/95 border-r border-border/60 px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground text-right"
              style={{ width: NUM_COL_W }}
            >
              #
            </div>
            {columns.map((c) => {
              const s = sort?.col === c ? sort.dir : null;
              return (
                <div key={c} className="shrink-0 px-3 py-2.5" style={{ width: COL_WIDTH }}>
                  <button
                    onClick={() => toggleSort(c)}
                    className="inline-flex items-center gap-1.5 text-left font-medium text-[11.5px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition truncate max-w-full"
                    title={c}
                  >
                    <span className="truncate">{c}</span>
                    {s === "asc" ? (
                      <ArrowUp className="w-3 h-3 shrink-0" />
                    ) : s === "desc" ? (
                      <ArrowDown className="w-3 h-3 shrink-0" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-50 shrink-0" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {showFilters && (
            <div
              className="sticky top-[42px] z-20 flex bg-secondary/95 backdrop-blur border-b border-border/70"
              style={{ width: totalWidth }}
            >
              <div
                className="shrink-0 sticky left-0 z-30 bg-secondary/95 border-r border-border/60"
                style={{ width: NUM_COL_W }}
              />
              {columns.map((c) => (
                <div key={c} className="shrink-0 px-2 py-1.5" style={{ width: COL_WIDTH }}>
                  <div className="relative">
                    <input
                      value={colFilters[c] ?? ""}
                      onChange={(e) => {
                        setColFilters((f) => ({ ...f, [c]: e.target.value }));
                        setPage(0);
                      }}
                      placeholder="filter…"
                      className="w-full h-7 pl-2 pr-6 rounded-md border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary/40"
                    />
                    {colFilters[c] && (
                      <button
                        onClick={() =>
                          setColFilters((f) => {
                            const n = { ...f };
                            delete n[c];
                            return n;
                          })
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Body */}
          <div
            style={{
              height: virt.getTotalSize() || ROW_H,
              position: "relative",
              width: totalWidth,
            }}
          >
            {pageRows.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-12 w-full">
                No rows match your filters.
              </div>
            )}
            {virt.getVirtualItems().map((v) => {
              const r = pageRows[v.index];
              const rowNum = start + v.index + 1;
              return (
                <div
                  key={v.key}
                  className={cn(
                    "flex items-center border-b border-border/40 hover:bg-primary/5 transition-colors",
                    v.index % 2 && "bg-secondary/25",
                  )}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    height: v.size,
                    width: totalWidth,
                    transform: `translateY(${v.start}px)`,
                  }}
                >
                  <div
                    className="shrink-0 sticky left-0 z-10 h-full flex items-center justify-end px-3 border-r border-border/50 bg-background/95 backdrop-blur text-right tabular-nums text-[11px] text-muted-foreground"
                    style={{ width: NUM_COL_W }}
                  >
                    {rowNum}
                  </div>
                  {columns.map((c) => {
                    const val = fmt(r[c]);
                    return (
                      <div
                        key={c}
                        className="shrink-0 h-full flex items-center px-3 text-sm truncate"
                        style={{ width: COL_WIDTH }}
                        title={val}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-1.5 px-4 py-3 border-t border-border/70 text-xs">
        <button
          className="h-8 px-3 rounded-md border border-border hover:bg-secondary disabled:opacity-40 disabled:pointer-events-none"
          onClick={() => setPage(0)}
          disabled={safePage === 0}
        >
          First
        </button>
        <button
          className="h-8 px-3 rounded-md border border-border hover:bg-secondary disabled:opacity-40 disabled:pointer-events-none"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={safePage === 0}
        >
          Prev
        </button>
        <button
          className="h-8 px-3 rounded-md border border-border hover:bg-secondary disabled:opacity-40 disabled:pointer-events-none"
          onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
          disabled={safePage >= pageCount - 1}
        >
          Next
        </button>
        <button
          className="h-8 px-3 rounded-md border border-border hover:bg-secondary disabled:opacity-40 disabled:pointer-events-none"
          onClick={() => setPage(pageCount - 1)}
          disabled={safePage >= pageCount - 1}
        >
          Last
        </button>
      </div>
    </div>
  );
}
