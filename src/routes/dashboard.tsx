import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Rows3,
  Columns3,
  HardDrive,
  AlertTriangle,
  Copy,
  Hash,
  Tag,
  ToggleRight,
  Calendar,
  Type,
  Sparkles,
  Gauge,
  TrendingUp,
  Target,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { EmptyState } from "@/components/layout/empty-state";
import { StatCard } from "@/components/dashboard/stat-card";
import { QualityRing } from "@/components/dashboard/quality-ring";
import { ChartPanel } from "@/components/charts/chart-panel";
import { useDatasetStore } from "@/store/dataset-store";
import { formatBytes, formatNumber } from "@/lib/profile";
import {
  categoricalValues,
  histogram,
  numericValues,
  timeSeries,
  topCategories,
  totalOutliers,
} from "@/lib/analytics";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — CleanFlow" },
      {
        name: "description",
        content: "Interactive analytics dashboard with KPIs, custom widgets and cross-filters.",
      },
    ],
  }),
  component: DashboardPage,
});

const COLORS = ["#7c3aed", "#3b82f6", "#a855f7", "#0ea5e9", "#22c55e", "#f59e0b"];

function DashboardPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const [kpiCol, setKpiCol] = useState<string>("");

  const numericCols = useMemo(
    () =>
      dataset
        ? dataset.profile.columnProfiles.filter((c) => c.type === "numeric").map((c) => c.name)
        : [],
    [dataset],
  );
  const categoricalCols = useMemo(
    () =>
      dataset
        ? dataset.profile.columnProfiles
            .filter((c) => c.type === "categorical" || c.type === "boolean")
            .map((c) => c.name)
        : [],
    [dataset],
  );
  const datetimeCols = useMemo(
    () =>
      dataset
        ? dataset.profile.columnProfiles.filter((c) => c.type === "datetime").map((c) => c.name)
        : [],
    [dataset],
  );

  const activeKpi = kpiCol || numericCols[0] || "";
  const kpiStats = useMemo(() => {
    if (!dataset || !activeKpi) return null;
    const vs = numericValues(dataset.rows, activeKpi);
    if (!vs.length) return null;
    const sum = vs.reduce((a, b) => a + b, 0);
    const mean = sum / vs.length;
    const sorted = [...vs].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const sd = Math.sqrt(vs.reduce((s, v) => s + (v - mean) ** 2, 0) / vs.length);
    return {
      sum,
      mean,
      median,
      sd,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      count: vs.length,
    };
  }, [dataset, activeKpi]);

  if (!dataset)
    return (
      <EmptyState
        icon={Gauge}
        title="Analytics Dashboard"
        body="Upload a dataset to see KPIs, distributions, top categories and time series analytics."
      />
    );

  const p = dataset.profile;
  const cells = p.rows * p.columns || 1;
  const completeness = 100 - (p.missingTotal / cells) * 100;
  const outliers = totalOutliers(dataset);

  const firstCat = categoricalCols[0];
  const firstDate = datetimeCols[0];
  const firstNum = numericCols[0];
  const secondNum = numericCols[1];

  return (
    <div className="px-4 lg:px-8 py-8 max-w-[1600px] mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Analytics dashboard
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{dataset.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live-recalculated from the complete dataset ({formatNumber(p.rows)} rows).
        </p>
      </motion.div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Rows" value={formatNumber(p.rows)} icon={Rows3} tone="primary" />
        <StatCard label="Columns" value={String(p.columns)} icon={Columns3} tone="accent" />
        <StatCard label="Memory" value={formatBytes(p.memoryBytes)} icon={HardDrive} tone="info" />
        <StatCard
          label="Missing"
          value={formatNumber(p.missingTotal)}
          hint={`${(100 - completeness).toFixed(2)}% of cells`}
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Duplicates"
          value={formatNumber(p.duplicateRows)}
          hint={`${((p.duplicateRows / (p.rows || 1)) * 100).toFixed(2)}%`}
          icon={Copy}
          tone="neutral"
        />
        <StatCard
          label="Outliers"
          value={formatNumber(outliers)}
          hint="1.5×IQR rule"
          icon={Target}
          tone="warning"
        />
        <StatCard label="Numeric" value={String(p.numericCols)} icon={Hash} tone="primary" />
        <StatCard label="Categorical" value={String(p.categoricalCols)} icon={Tag} tone="accent" />
        <StatCard label="Boolean" value={String(p.booleanCols)} icon={ToggleRight} tone="info" />
        <StatCard label="Datetime" value={String(p.datetimeCols)} icon={Calendar} tone="warning" />
        <StatCard label="Text" value={String(p.textCols)} icon={Type} tone="neutral" />
        <StatCard
          label="Quality score"
          value={`${p.qualityScore}`}
          hint="/ 100"
          icon={Sparkles}
          tone="success"
        />
      </div>

      {/* Quality ring + custom KPI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-6">
          <QualityRing score={p.qualityScore} />
          <div className="grid grid-cols-2 gap-3 mt-6 text-center">
            <MiniMetric label="Completeness" value={`${completeness.toFixed(1)}%`} />
            <MiniMetric
              label="Uniqueness"
              value={`${(100 - (p.duplicateRows / (p.rows || 1)) * 100).toFixed(1)}%`}
            />
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Custom KPI</h3>
              <p className="text-sm text-muted-foreground">
                Pick any numeric column to compute sum, mean, median, σ and range.
              </p>
            </div>
            <select
              value={activeKpi}
              onChange={(e) => setKpiCol(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border bg-background text-sm"
            >
              {numericCols.length === 0 && <option>No numeric columns</option>}
              {numericCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {kpiStats ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <MiniMetric label="Sum" value={formatNumber(Math.round(kpiStats.sum))} tone />
              <MiniMetric label="Mean" value={kpiStats.mean.toFixed(3)} />
              <MiniMetric label="Median" value={kpiStats.median.toFixed(3)} />
              <MiniMetric label="Std dev" value={kpiStats.sd.toFixed(3)} />
              <MiniMetric label="Min" value={kpiStats.min.toFixed(3)} />
              <MiniMetric label="Max" value={kpiStats.max.toFixed(3)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select a column to compute KPIs.</p>
          )}
        </div>
      </div>

      {/* Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {firstNum && (
          <ChartPanel title={`Distribution of ${firstNum}`} kind="Histogram">
            <ResponsiveContainer>
              <BarChart data={histogram(numericValues(dataset.rows, firstNum), 20)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="bin" tick={{ fontSize: 10 }} interval={2} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
        )}
        {firstCat && (
          <ChartPanel title={`Top values in ${firstCat}`} kind="Bar chart">
            <ResponsiveContainer>
              <BarChart
                data={topCategories(categoricalValues(dataset.rows, firstCat))}
                layout="vertical"
                margin={{ left: 40 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip />
                <Bar dataKey="count" fill={COLORS[1]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
        )}
        {firstDate && firstNum && (
          <ChartPanel title={`${firstNum} over time`} kind="Line chart">
            <ResponsiveContainer>
              <LineChart data={timeSeries(dataset.rows, firstDate, firstNum, "month")}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="t" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={COLORS[2]}
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        )}
        {firstCat && (
          <ChartPanel title={`Share of ${firstCat}`} kind="Donut">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={topCategories(categoricalValues(dataset.rows, firstCat), 8)}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={90}
                  innerRadius={45}
                >
                  {topCategories(categoricalValues(dataset.rows, firstCat), 8).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartPanel>
        )}
      </div>
    </div>
  );
}

function MiniMetric({ label, value, tone }: { label: string; value: string; tone?: boolean }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div
        className={`font-display text-xl font-semibold mt-0.5 tabular-nums ${tone ? "text-primary" : ""}`}
      >
        {value}
      </div>
    </div>
  );
}
