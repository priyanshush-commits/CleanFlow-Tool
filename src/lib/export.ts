import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { CellValue, Dataset } from "./types";
import type { PipelineStep } from "./types";
import { generateInsights } from "./insights";
import { formatBytes, formatNumber } from "./profile";

function cellToPrimitive(v: CellValue): string | number | boolean | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  return v;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCSV(dataset: Dataset) {
  const esc = (v: CellValue) => {
    if (v === null || v === undefined) return "";
    const s = v instanceof Date ? v.toISOString() : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = dataset.columns.map(esc).join(",");
  const body = dataset.rows.map((r) => dataset.columns.map((c) => esc(r[c])).join(",")).join("\n");
  download(new Blob([header + "\n" + body], { type: "text/csv" }), "cleanflow_cleaned_data.csv");
}

export function exportJSON(dataset: Dataset) {
  const rows = dataset.rows.map((r) => {
    const rec: Record<string, unknown> = {};
    for (const c of dataset.columns) rec[c] = cellToPrimitive(r[c]);
    return rec;
  });
  download(
    new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
    `${dataset.name}.json`,
  );
}

export function exportExcel(dataset: Dataset) {
  const ws = XLSX.utils.json_to_sheet(
    dataset.rows.map((r) => {
      const rec: Record<string, unknown> = {};
      for (const c of dataset.columns) rec[c] = cellToPrimitive(r[c]);
      return rec;
    }),
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  const profile = XLSX.utils.json_to_sheet(dataset.profile.columnProfiles);
  XLSX.utils.book_append_sheet(wb, profile, "Profile");
  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  download(
    new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "cleanflow_cleaned_data.xlsx",
  );
}

export function exportPDFReport(dataset: Dataset, pipeline: PipelineStep[]) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const p = dataset.profile;

  // Cover
  doc.setFillColor(124, 58, 237);
  doc.rect(0, 0, w, 180, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text("CleanFlow Data Studio", 40, 80);
  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text("Dataset Quality & Insights Report", 40, 108);
  doc.setFontSize(11);
  doc.text(`${dataset.name}`, 40, 138);
  doc.text(new Date().toLocaleString(), 40, 156);

  // Summary
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Executive Summary", 40, 220);

  autoTable(doc, {
    startY: 235,
    theme: "grid",
    headStyles: { fillColor: [124, 58, 237], textColor: 255 },
    styles: { fontSize: 10 },
    head: [["Metric", "Value"]],
    body: [
      ["Rows", formatNumber(p.rows)],
      ["Columns", String(p.columns)],
      ["Memory", formatBytes(p.memoryBytes)],
      [
        "Missing cells",
        `${formatNumber(p.missingTotal)} (${((p.missingTotal / (p.rows * p.columns || 1)) * 100).toFixed(2)}%)`,
      ],
      [
        "Duplicate rows",
        `${formatNumber(p.duplicateRows)} (${((p.duplicateRows / (p.rows || 1)) * 100).toFixed(2)}%)`,
      ],
      ["Quality score", `${p.qualityScore} / 100`],
      ["Numeric cols", String(p.numericCols)],
      ["Categorical cols", String(p.categoricalCols)],
      ["Datetime cols", String(p.datetimeCols)],
      ["Boolean cols", String(p.booleanCols)],
      ["Text cols", String(p.textCols)],
    ],
  });

  // Column profiles
  doc.addPage();
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Column Profiles", 40, 50);
  autoTable(doc, {
    startY: 65,
    theme: "striped",
    headStyles: { fillColor: [124, 58, 237], textColor: 255 },
    styles: { fontSize: 8 },
    head: [["Column", "Type", "Missing", "Unique", "Min", "Max", "Mean"]],
    body: p.columnProfiles.map((c) => [
      c.name,
      c.type,
      `${c.missing} (${c.missingPct.toFixed(1)}%)`,
      formatNumber(c.unique),
      c.min !== undefined ? String(c.min).slice(0, 18) : "—",
      c.max !== undefined ? String(c.max).slice(0, 18) : "—",
      c.mean !== undefined ? c.mean.toFixed(3) : "—",
    ]),
  });

  // Insights
  doc.addPage();
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Insights & Recommendations", 40, 50);
  const insights = generateInsights(dataset);
  autoTable(doc, {
    startY: 65,
    theme: "grid",
    headStyles: { fillColor: [124, 58, 237], textColor: 255 },
    styles: { fontSize: 9, cellPadding: 6 },
    head: [["Type", "Title", "Details"]],
    body: insights.map((i) => [i.kind, i.title, i.body]),
    columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 130 } },
  });

  // Pipeline
  doc.addPage();
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Transformation Pipeline", 40, 50);
  autoTable(doc, {
    startY: 65,
    theme: "striped",
    headStyles: { fillColor: [124, 58, 237], textColor: 255 },
    styles: { fontSize: 8 },
    head: [["#", "Stage", "Title", "Rows Δ", "Cols Δ", "Time"]],
    body: pipeline.map((s, i) => [
      String(i + 1),
      s.kind,
      s.title,
      formatNumber(s.rowsAffected),
      String(s.columnsAffected),
      `${s.executionMs} ms`,
    ]),
  });

  // Footer page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(140);
    doc.text(
      `CleanFlow · Page ${i} of ${pageCount}`,
      w - 40,
      doc.internal.pageSize.getHeight() - 20,
      { align: "right" },
    );
  }

  doc.save("cleanflow_report.pdf");
}
