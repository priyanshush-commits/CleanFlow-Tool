import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { ChartPanel } from "@/components/charts/chart-panel";
import { useDatasetStore } from "@/store/dataset-store";
import {
  boxStats,
  categoricalValues,
  correlationMatrix,
  histogram,
  numericValues,
  recommendCharts,
  scatterSample,
  timeSeries,
  topCategories,
} from "@/lib/analytics";

export const Route = createFileRoute("/charts")({
  head: () => ({
    meta: [
      { title: "Charts — CleanFlow" },
      {
        name: "description",
        content:
          "Auto-generated histograms, bar charts, scatter, line, pie, correlation heatmap and box plots.",
      },
    ],
  }),
  component: ChartsPage,
});

const COLORS = [
  "hsl(262 83% 58%)",
  "hsl(230 80% 60%)",
  "hsl(280 75% 65%)",
  "hsl(200 85% 55%)",
  "hsl(145 60% 50%)",
  "hsl(35 90% 55%)",
  "hsl(0 75% 60%)",
  "hsl(320 70% 60%)",
];

function ChartsPage() {
  const dataset = useDatasetStore((s) => s.dataset);
  const [customCat, setCustomCat] = useState<string>("");
  const [customNumX, setCustomNumX] = useState<string>("");
  const [customNumY, setCustomNumY] = useState<string>("");

  const recs = useMemo(() => (dataset ? recommendCharts(dataset) : []), [dataset]);

  if (!dataset)
    return (
      <EmptyState
        icon={BarChart3}
        title="Charts"
        body="Upload a dataset to auto-generate histograms, bar charts, correlation matrices, scatter and box plots."
      />
    );

  const numericCols = dataset.profile.columnProfiles
    .filter((c) => c.type === "numeric")
    .map((c) => c.name);
  const categoricalCols = dataset.profile.columnProfiles
    .filter((c) => c.type === "categorical" || c.type === "boolean")
    .map((c) => c.name);

  const corr =
    numericCols.length >= 2 ? correlationMatrix(dataset.rows, numericCols.slice(0, 8)) : [];
  const corrCols = Array.from(new Set(corr.map((c) => c.x)));

  return (
    <div className="px-4 lg:px-8 py-8 max-w-[1600px] mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Charts
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
          Auto-generated visualizations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {recs.length} charts recommended based on column types · full dataset (
          {dataset.profile.rows.toLocaleString()} rows) analyzed.
        </p>
      </motion.div>

      {/* Custom builder */}
      <section className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-md p-5">
        <h3 className="font-display text-lg font-semibold mb-3">Custom chart builder</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FieldSelect
            label="Categorical column"
            value={customCat}
            options={categoricalCols}
            onChange={setCustomCat}
          />
          <FieldSelect
            label="Numeric X"
            value={customNumX}
            options={numericCols}
            onChange={setCustomNumX}
          />
          <FieldSelect
            label="Numeric Y"
            value={customNumY}
            options={numericCols}
            onChange={setCustomNumY}
          />
        </div>
        {customCat && (
          <div className="mt-4">
            <ChartPanel title={`Distribution of ${customCat}`} kind="Bar (custom)">
              <ResponsiveContainer>
                <BarChart data={topCategories(categoricalValues(dataset.rows, customCat))}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill={COLORS[0]} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>
          </div>
        )}
        {customNumX && customNumY && customNumX !== customNumY && (
          <div className="mt-4">
            <ChartPanel title={`${customNumX} vs ${customNumY}`} kind="Scatter (custom)">
              <ResponsiveContainer>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" dataKey="x" name={customNumX} tick={{ fontSize: 11 }} />
                  <YAxis type="number" dataKey="y" name={customNumY} tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter
                    data={scatterSample(dataset.rows, customNumX, customNumY)}
                    fill={COLORS[1]}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </ChartPanel>
          </div>
        )}
      </section>

      {/* Auto charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {recs.map((r, i) => {
          if (r.kind === "histogram") {
            const data = histogram(numericValues(dataset.rows, r.col), 20);
            return (
              <ChartPanel key={i} title={`Distribution: ${r.col}`} kind="Histogram">
                <ResponsiveContainer>
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="bin" tick={{ fontSize: 10 }} interval={2} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartPanel>
            );
          }
          if (r.kind === "bar") {
            const data = topCategories(categoricalValues(dataset.rows, r.col));
            return (
              <ChartPanel key={i} title={`Top values: ${r.col}`} kind="Bar chart">
                <ResponsiveContainer>
                  <BarChart data={data} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill={COLORS[i % COLORS.length]} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartPanel>
            );
          }
          if (r.kind === "pie") {
            const data = topCategories(categoricalValues(dataset.rows, r.col), 8);
            return (
              <ChartPanel key={i} title={`Share: ${r.col}`} kind="Pie chart">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={data}
                      dataKey="count"
                      nameKey="name"
                      outerRadius={90}
                      innerRadius={45}
                    >
                      {data.map((_, j) => (
                        <Cell key={j} fill={COLORS[j % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartPanel>
            );
          }
          if (r.kind === "line") {
            const data = timeSeries(dataset.rows, r.x, r.y, "month");
            return (
              <ChartPanel key={i} title={`${r.y} over time`} kind="Line chart">
                <ResponsiveContainer>
                  <AreaChart data={data}>
                    <defs>
                      <linearGradient id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.5} />
                        <stop offset="100%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="t" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={COLORS[i % COLORS.length]}
                      fill={`url(#grad-${i})`}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartPanel>
            );
          }
          if (r.kind === "scatter") {
            return (
              <ChartPanel key={i} title={`${r.x} vs ${r.y}`} kind="Scatter">
                <ResponsiveContainer>
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" dataKey="x" name={r.x} tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="y" name={r.y} tick={{ fontSize: 11 }} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                    <Scatter
                      data={scatterSample(dataset.rows, r.x, r.y)}
                      fill={COLORS[i % COLORS.length]}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartPanel>
            );
          }
          if (r.kind === "box") {
            const stats = boxStats(numericValues(dataset.rows, r.col));
            if (!stats) return null;
            return (
              <ChartPanel key={i} title={`Box plot: ${r.col}`} kind="Box plot">
                <BoxPlot stats={stats} color={COLORS[i % COLORS.length]} />
              </ChartPanel>
            );
          }
          if (r.kind === "correlation") {
            return (
              <ChartPanel
                key={i}
                title="Correlation matrix"
                kind="Heatmap"
                className="lg:col-span-2"
              >
                <CorrelationHeatmap cols={corrCols} data={corr} />
              </ChartPanel>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}

function FieldSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="text-sm">
      <span className="block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm"
      >
        <option value="">— choose —</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function BoxPlot({
  stats,
  color,
}: {
  stats: NonNullable<ReturnType<typeof boxStats>>;
  color: string;
}) {
  const W = 500,
    H = 200,
    PAD = 40;
  const { min, q1, median, q3, max } = stats;
  const range = max - min || 1;
  const scale = (v: number) => PAD + ((v - min) / range) * (W - 2 * PAD);
  const y = H / 2;
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <line x1={scale(min)} y1={y} x2={scale(max)} y2={y} stroke={color} strokeWidth={1.5} />
      <line
        x1={scale(min)}
        y1={y - 20}
        x2={scale(min)}
        y2={y + 20}
        stroke={color}
        strokeWidth={1.5}
      />
      <line
        x1={scale(max)}
        y1={y - 20}
        x2={scale(max)}
        y2={y + 20}
        stroke={color}
        strokeWidth={1.5}
      />
      <rect
        x={scale(q1)}
        y={y - 40}
        width={scale(q3) - scale(q1)}
        height={80}
        fill={color}
        fillOpacity={0.25}
        stroke={color}
        strokeWidth={1.5}
      />
      <line
        x1={scale(median)}
        y1={y - 40}
        x2={scale(median)}
        y2={y + 40}
        stroke={color}
        strokeWidth={2.5}
      />
      {[
        ["min", min],
        ["Q1", q1],
        ["med", median],
        ["Q3", q3],
        ["max", max],
      ].map(([label, v]) => (
        <text
          key={String(label)}
          x={scale(v as number)}
          y={y + 65}
          textAnchor="middle"
          fontSize={10}
          fill="currentColor"
          className="text-muted-foreground"
        >
          {(v as number).toFixed(2)}
        </text>
      ))}
    </svg>
  );
}

function CorrelationHeatmap({
  cols,
  data,
}: {
  cols: string[];
  data: { x: string; y: string; r: number }[];
}) {
  const n = cols.length;
  if (n === 0) return null;
  const cell = Math.min(60, 460 / n);
  const label = 100;
  const W = label + n * cell + 20;
  const H = label + n * cell + 20;
  const color = (r: number) => {
    // -1 red, 0 white, +1 primary
    if (r >= 0) {
      const alpha = Math.max(0.06, r);
      return `hsla(262, 83%, 58%, ${alpha})`;
    }
    return `hsla(0, 75%, 60%, ${Math.max(0.06, -r)})`;
  };
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      {cols.map((c, i) => (
        <text
          key={"top" + c}
          x={label + i * cell + cell / 2}
          y={label - 8}
          fontSize={10}
          textAnchor="end"
          transform={`rotate(-45, ${label + i * cell + cell / 2}, ${label - 8})`}
          fill="currentColor"
          className="text-muted-foreground"
        >
          {c.slice(0, 12)}
        </text>
      ))}
      {cols.map((c, i) => (
        <text
          key={"left" + c}
          x={label - 8}
          y={label + i * cell + cell / 2 + 3}
          fontSize={10}
          textAnchor="end"
          fill="currentColor"
          className="text-muted-foreground"
        >
          {c.slice(0, 12)}
        </text>
      ))}
      {data.map((d, i) => {
        const xi = cols.indexOf(d.x);
        const yi = cols.indexOf(d.y);
        if (xi < 0 || yi < 0) return null;
        return (
          <g key={i}>
            <rect
              x={label + xi * cell}
              y={label + yi * cell}
              width={cell}
              height={cell}
              fill={color(d.r)}
              stroke="rgba(0,0,0,0.05)"
            />
            <text
              x={label + xi * cell + cell / 2}
              y={label + yi * cell + cell / 2 + 3}
              fontSize={9}
              textAnchor="middle"
              fill={Math.abs(d.r) > 0.5 ? "#fff" : "currentColor"}
            >
              {d.r.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
