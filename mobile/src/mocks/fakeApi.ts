// Synthetic mock responses matching docs/interface.md. No real personal data.
import type {
  DocumentAnalysis,
  DocumentList,
  DocumentSummary,
  FiledDocument,
  FolderName,
  FolderOverview,
  HealthStatus,
  SearchAnswer,
} from "../api/types";
import { FOLDERS } from "../api/types";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ok = <T,>(result: T, warnings: string[] = []) => ({ result, warnings });

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const docs: DocumentSummary[] = [
  mk("doc_m1", "2026_12_09_Allianz_CarInsurancePolicy.pdf", "Insurance", "insurance", "2026-12-09", "Allianz", null, daysAgo(2)),
  mk("doc_m2", "2026_12_04_Vodafone_InvoiceNovember.pdf", "Invoices", "invoice", "2026-12-04", "Vodafone", 39.99, daysAgo(7)),
  mk("doc_m3", "2026_11_20_Landlord_RentContractUpdate.pdf", "Contracts", "contract", "2026-11-20", "Landlord", null, daysAgo(21)),
  mk("doc_m4", "2025_03_14_MediaMarkt_WashingMachine.pdf", "Invoices", "invoice", "2025-03-14", "MediaMarkt", 549.0, daysAgo(300)),
  mk("doc_m5", "2026_09_19_Apple_LaptopCharger.pdf", "Invoices", "invoice", "2026-09-19", "Apple", 89.0, daysAgo(80)),
  mk("doc_m6", "2026_07_04_IKEA_StandingDesk.pdf", "Invoices", "receipt", "2026-07-04", "IKEA", 279.0, daysAgo(160)),
  mk("doc_m7", "2026_05_12_Vattenfall_ElectricityStatement.pdf", "Invoices", "invoice", "2026-05-12", "Vattenfall", 112.4, daysAgo(210)),
  mk("doc_m8", "2026_02_08_Amazon_MultiportHub.pdf", "Invoices", "invoice", "2026-02-08", "Amazon", 34.5, daysAgo(300)),
  mk("doc_m9", "2026_03_02_Sparkasse_AccountStatement.pdf", "Bank", "bank", "2026-03-02", "Sparkasse", null, daysAgo(280)),
  mk("doc_m10", "2026_06_30_Finanzamt_TaxAssessment2025.pdf", "Taxes", "tax", "2026-06-30", "Finanzamt", 412.0, daysAgo(160)),
  mk("doc_m11", "2026_10_14_DrMeyer_DentalInvoice.pdf", "Medical", "medical", "2026-10-14", "Dr Meyer", 86.2, daysAgo(58)),
  mk("doc_m12", "2026_01_15_HUK_LiabilityInsurance.pdf", "Insurance", "insurance", "2026-01-15", "HUK", null, daysAgo(330)),
];

function mk(
  document_id: string,
  filename: string,
  folder: FolderName,
  doc_type: string,
  date: string,
  sender: string,
  amount: number | null,
  filed_at: string,
): DocumentSummary {
  return {
    document_id,
    filename,
    folder,
    doc_type,
    date,
    sender,
    amount,
    currency: amount === null ? null : "EUR",
    status: "filed",
    file_url: `/api/documents/${document_id}/file`,
    sha256: "9f2c" + document_id,
    filed_at,
  };
}

const staged = new Map<string, DocumentAnalysis>();

export async function health() {
  await wait(150);
  return ok<HealthStatus>({
    status: "online",
    host_label: "Julius-PC · local",
    lemonade_reachable: true,
    active_model: "Qwen3-VL-4B-Instruct-GGUF",
    device: "GPU",
    tokens_per_s: 30.5,
    telemetry: false,
  });
}

export async function analyze(file: File) {
  await wait(1800);
  const today = new Date().toISOString().slice(0, 10);
  const isPhoto = file.type.startsWith("image/");
  const a: DocumentAnalysis = {
    upload_id: `upl_${Math.random().toString(16).slice(2, 10)}`,
    original_filename: file.name,
    doc_type: "invoice",
    title: "Washing machine purchase",
    date: isPhoto ? today : "2025-03-14",
    sender: "MediaMarkt",
    amount: 549.0,
    currency: "EUR",
    items: ["Bosch WGG14400 washing machine"],
    summary: "Invoice from MediaMarkt for a Bosch washing machine, 549 EUR.",
    language: "de",
    suggested_filename: `${(isPhoto ? today : "2025-03-14").replaceAll("-", "_")}_MediaMarkt_WashingMachine.pdf`,
    suggested_folder: "Invoices",
    reason: "Invoice for a household appliance with a 24-month warranty.",
    confidence: 0.94,
    quality: { status: "green", image_checks: null, missing_fields: [], math_ok: true, message: null },
  };
  staged.set(a.upload_id, a);
  return ok(a);
}

export async function file(upload_id: string, filename: string, folder: FolderName) {
  await wait(400);
  if (!staged.has(upload_id)) throw new Error("not_fileable");
  const filed: FiledDocument = {
    document_id: `doc_${upload_id.slice(4)}`,
    filename,
    folder,
    folder_created: false,
    indexed: true,
    sha256: "9f2c…",
  };
  const a = staged.get(upload_id)!;
  docs.unshift(mk(filed.document_id, filename, folder, a.doc_type, a.date ?? "", a.sender ?? "", a.amount, new Date().toISOString()));
  return ok(filed);
}

export async function ask(question: string) {
  await wait(1500);
  const q = question.toLowerCase();
  if (q.includes("insurance") || q.includes("versicherung")) {
    return ok<SearchAnswer>({
      answer: "Your Allianz car insurance renews on 1 January 2027. The notice period ends on 30 November.",
      sources: [{ document_id: "doc_m1", filename: "2026_12_09_Allianz_CarInsurancePolicy.pdf", folder: "Insurance", page: 2, snippet: "Vertragsverlängerung zum 01.01.2027 … Kündigungsfrist 1 Monat", score: 0.88 }],
    });
  }
  if (q.includes("rent") || q.includes("miet")) {
    return ok<SearchAnswer>({
      answer: "Your updated rent contract is from 20 November 2026. The new monthly rent is 1.140,00 €.",
      sources: [{ document_id: "doc_m3", filename: "2026_11_20_Landlord_RentContractUpdate.pdf", folder: "Contracts", page: 1, snippet: "Miete ab 01.01.2027: 1.140,00 € monatlich", score: 0.86 }],
    });
  }
  return ok<SearchAnswer>({
    answer: "Here it is: MediaMarkt, 14 March 2025, 549,00 €. Your warranty is valid until 14 March 2027.",
    sources: [
      {
        document_id: "doc_m4",
        filename: "2025_03_14_MediaMarkt_WashingMachine.pdf",
        folder: "Invoices",
        page: 1,
        snippet: "Bosch WGG14400 … 549,00 EUR … Garantie 24 Monate",
        score: 0.91,
      },
    ],
  });
}

export async function folders() {
  await wait(120);
  const counts = FOLDERS.map((name) => ({ name, count: docs.filter((d) => d.folder === name).length }));
  return ok<FolderOverview>({ total_documents: docs.length, folders: counts });
}

export async function documents(folder?: FolderName) {
  await wait(120);
  return ok<DocumentList>({ documents: docs.filter((d) => !folder || d.folder === folder) });
}
