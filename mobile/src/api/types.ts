// DTOs mirror docs/interface.md. Keep in sync with the backend contract.

export const FOLDERS = ["Invoices", "Contracts", "Insurance", "Bank", "Taxes", "Medical", "Other"] as const;
export type FolderName = (typeof FOLDERS)[number];

export interface Meta {
  model?: string;
  device?: string;
  duration_s?: number;
  tokens_per_s?: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface Envelope<T> {
  ok: boolean;
  result: T | null;
  warnings: string[];
  meta: Meta | null;
  error: ApiError | null;
}

export interface HealthStatus {
  status: "online" | "offline" | string;
  host_label: string;
  lemonade_reachable: boolean;
  active_model: string | null;
  device: string | null;
  tokens_per_s: number | null;
  telemetry: boolean;
}

export interface Quality {
  status: "green" | "yellow" | "red";
  image_checks: unknown | null;
  missing_fields: string[];
  math_ok: boolean | null;
  message: string | null;
}

export interface DocumentAnalysis {
  upload_id: string;
  original_filename: string;
  doc_type: string;
  title: string | null;
  date: string | null;
  sender: string | null;
  amount: number | null;
  currency: string | null;
  items: string[] | null;
  summary: string | null;
  language: string | null;
  suggested_filename: string;
  suggested_folder: FolderName;
  reason: string | null;
  confidence: number;
  quality: Quality;
}

export interface FiledDocument {
  document_id: string;
  filename: string;
  folder: FolderName;
  folder_created: boolean;
  indexed: boolean;
  sha256: string;
}

export interface Source {
  document_id: string;
  filename: string;
  folder: FolderName;
  page: number;
  snippet: string;
  score: number;
}

export interface SearchAnswer {
  answer: string;
  sources: Source[];
}

export interface FolderOverview {
  total_documents: number;
  folders: { name: FolderName; count: number }[];
}

export interface DocumentSummary {
  document_id: string;
  filename: string;
  folder: FolderName;
  doc_type: string;
  date: string | null;
  sender: string | null;
  amount: number | null;
  currency: string | null;
  status: string;
  file_url: string;
  sha256: string;
  /** Client-side only: when this session filed it. */
  filed_at?: string;
}

export interface DocumentList {
  documents: DocumentSummary[];
}
