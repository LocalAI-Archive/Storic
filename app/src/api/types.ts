export const FLAT_FOLDERS = [
  'Invoices',
  'Contracts',
  'Insurance',
  'Bank',
  'Taxes',
  'Medical',
  'Other',
] as const;

export type FolderName = (typeof FLAT_FOLDERS)[number];

export type DocType =
  | 'invoice'
  | 'receipt'
  | 'contract'
  | 'terms'
  | 'bank'
  | 'insurance'
  | 'tax'
  | 'medical'
  | 'letter'
  | 'other';

export type QualityStatus = 'green' | 'yellow' | 'red';

export const AUTO_FILE_CONFIDENCE_THRESHOLD = 0.6;

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiMeta {
  model?: string | null;
  device?: string | null;
  duration_s?: number | null;
  tokens_per_s?: number | null;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  result: T | null;
  warnings: string[];
  meta: ApiMeta;
  error: ApiError | null;
}

export interface HealthStatus {
  status: string;
  host_label: string;
  lemonade_reachable: boolean;
  active_model: string;
  device: string;
  tokens_per_s: number | null;
  telemetry: boolean;
}

export interface DocumentQuality {
  field_matches?: Record<string, boolean> | null;
  status: QualityStatus;
  image_checks: Record<string, unknown> | null;
  missing_fields: string[];
  math_ok: boolean | null;
  message: string | null;
}

export interface DocumentAnalysis {
  upload_id: string;
  original_filename: string;
  doc_type: DocType;
  title: string | null;
  date: string | null;
  sender: string | null;
  amount: number | null;
  currency: string | null;
  items: string[];
  summary: string | null;
  language: string | null;
  suggested_filename: string;
  suggested_folder: FolderName;
  reason: string;
  confidence: number;
  quality: DocumentQuality;
}

export interface FileDocumentRequest {
  upload_id: string;
  filename: string;
  folder: FolderName;
}

export interface FiledDocument {
  document_id: string;
  filename: string;
  folder: FolderName;
  folder_created: boolean;
  indexed: boolean;
  sha256: string;
}

export interface SearchSource {
  document_id: string;
  filename: string;
  folder: FolderName;
  page: number;
  snippet: string;
  score: number;
}

export interface SearchAnswer {
  answer: string;
  sources: SearchSource[];
}

export interface FolderCount {
  name: FolderName;
  count: number;
}

export interface FolderOverview {
  total_documents: number;
  folders: FolderCount[];
}

export interface DocumentListItem {
  document_id: string;
  filename: string;
  folder: FolderName;
  doc_type: DocType;
  date: string | null;
  sender: string | null;
  amount: number | null;
  currency: string | null;
  status: string;
  file_url: string;
  sha256: string;
  // Optional fields used when enriched or mocked; handled gracefully if omitted by backend.
  title?: string | null;
  summary?: string | null;
  pages?: number | null;
  confidence?: number | null;
  warranty_until?: string | null;
  added_label?: string | null;
}

export interface DocumentListResult {
  documents: DocumentListItem[];
}

export interface DeadlineItem {
  id: string;
  title: string;
  due_date: string;
  document_id?: string;
}
