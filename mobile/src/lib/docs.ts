import type { DocumentSummary } from "../api/types";

/** "2025_03_14_MediaMarkt_WashingMachine.pdf" -> "Washing Machine" (falls back to the filename). */
export function docTitle(d: DocumentSummary): string {
  const base = d.filename.replace(/\.[^.]+$/, "");
  const parts = base.split("_");
  const slug = parts.length >= 5 ? parts.slice(4).join(" ") : base;
  return slug.replace(/([a-z0-9])([A-Z][a-z])/g, "$1 $2").replace(/-/g, " ").trim() || d.filename;
}

export function money(amount: number | null, currency: string | null): string {
  if (amount === null) return "";
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: currency ?? "EUR" }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency ?? ""}`.trim();
  }
}

export function sumAmounts(docs: DocumentSummary[]): string {
  const eur = docs.filter((d) => d.amount !== null && (d.currency ?? "EUR") === "EUR");
  if (!eur.length) return "";
  return money(eur.reduce((a, d) => a + (d.amount ?? 0), 0), "EUR");
}
