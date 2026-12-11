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

export async function ask(_question: string) {
  await wait(1500);
  return ok<SearchAnswer>({
    answer: "I found the MediaMarkt invoice for the Bosch washing machine dated 14 March 2025. It includes a 24-month warranty.",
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
