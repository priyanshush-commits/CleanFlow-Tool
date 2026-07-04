import type { Dataset } from "./types";
import { correlationMatrix, numericValues, totalOutliers } from "./analytics";
import { formatBytes, formatNumber } from "./profile";

export interface Insight {
  kind: "positive" | "warning" | "info" | "critical" | "suggestion";
  title: string;
  body: string;
}

export function generateInsights(dataset: Dataset): Insight[] {
  const p = dataset.profile;
  const out: Insight[] = [];
  const cells = p.rows * p.columns || 1;
  const missingPct = (p.missingTotal / cells) * 100;
  const dupPct = (p.duplicateRows / (p.rows || 1)) * 100;

  out.push({
    kind: "info",
    title: "Executive summary",
    body: `Dataset "${dataset.name}" contains ${formatNumber(p.rows)} rows and ${p.columns} columns (~${formatBytes(p.memoryBytes)} in memory). Overall data-quality score is ${p.qualityScore}/100.`,
  });

  if (missingPct === 0)
    out.push({
      kind: "positive",
      title: "Fully populated",
      body: "No missing values detected across the dataset — completeness is 100%.",
    });
  else if (missingPct < 2)
    out.push({
      kind: "positive",
      title: "Low missingness",
      body: `Only ${missingPct.toFixed(2)}% of cells are missing. Simple imputation or drop is safe.`,
    });
  else if (missingPct < 10)
    out.push({
      kind: "warning",
      title: "Moderate missingness",
      body: `${missingPct.toFixed(2)}% of cells are missing. Consider mean/median imputation per column before modeling.`,
    });
  else
    out.push({
      kind: "critical",
      title: "High missingness",
      body: `${missingPct.toFixed(2)}% of cells are missing. Investigate the source or drop high-missing columns.`,
    });

  if (dupPct > 5)
    out.push({
      kind: "warning",
      title: "Duplicate rows detected",
      body: `${formatNumber(p.duplicateRows)} duplicate rows (${dupPct.toFixed(1)}%) can inflate statistics — recommend deduplication.`,
    });

  const outliers = totalOutliers(dataset);
  if (outliers > 0)
    out.push({
      kind: outliers > p.rows * 0.05 ? "warning" : "info",
      title: "Outliers present",
      body: `${formatNumber(outliers)} numeric outliers detected using 1.5×IQR fences. Review with box plots before modeling.`,
    });

  const highMiss = p.columnProfiles.filter((c) => c.missingPct > 40);
  if (highMiss.length)
    out.push({
      kind: "critical",
      title: `${highMiss.length} column(s) >40% missing`,
      body: `Columns ${highMiss.map((c) => `"${c.name}"`).join(", ")} have very high missingness — consider dropping.`,
    });

  const highCard = p.columnProfiles.filter(
    (c) => c.type !== "numeric" && c.unique === p.rows && p.rows > 20,
  );
  if (highCard.length)
    out.push({
      kind: "info",
      title: "Potential identifier columns",
      body: `${highCard.map((c) => `"${c.name}"`).join(", ")} have unique values on every row — likely primary keys.`,
    });

  // correlations
  const numericCols = p.columnProfiles.filter((c) => c.type === "numeric").map((c) => c.name);
  if (numericCols.length >= 2) {
    const matrix = correlationMatrix(dataset.rows, numericCols.slice(0, 10));
    const strong = matrix.filter((c) => c.x < c.y && Math.abs(c.r) >= 0.7);
    if (strong.length) {
      const top = strong.sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 3);
      out.push({
        kind: "info",
        title: "Strong correlations",
        body: top.map((c) => `${c.x} ↔ ${c.y}: r=${c.r.toFixed(2)}`).join(" · "),
      });
    }
  }

  // suggestions
  if (missingPct > 0)
    out.push({
      kind: "suggestion",
      title: "Recommendation",
      body: "Open the Cleaning Studio to impute missing values with mean/median/mode or drop incomplete rows.",
    });
  if (dupPct > 0)
    out.push({
      kind: "suggestion",
      title: "Recommendation",
      body: "Deduplicate rows to prevent inflated aggregates in the Dashboard and Reports.",
    });

  // distribution summaries
  for (const c of p.columnProfiles.filter((c) => c.type === "numeric").slice(0, 3)) {
    const nums = numericValues(dataset.rows, c.name);
    if (!nums.length) continue;
    const skew = c.mean && c.median ? c.mean - c.median : 0;
    out.push({
      kind: "info",
      title: `Distribution: ${c.name}`,
      body: `Mean ${c.mean?.toFixed(2)}, median ${c.median?.toFixed(2)}, σ ${c.std?.toFixed(2)}. ${
        Math.abs(skew) > (c.std ?? 0) * 0.3
          ? skew > 0
            ? "Right-skewed."
            : "Left-skewed."
          : "Approximately symmetric."
      }`,
    });
  }

  return out;
}
