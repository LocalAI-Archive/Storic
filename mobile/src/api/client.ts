// Single HTTP client for the FastAPI backend (docs/interface.md).
// VITE_USE_MOCK=true routes every call to src/mocks/fakeApi.ts.
import * as fake from "../mocks/fakeApi";
import type {
  DocumentAnalysis,
  DocumentList,
  Envelope,
  FiledDocument,
  FolderName,
  FolderOverview,
  HealthStatus,
  SearchAnswer,
} from "./types";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
export const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api").replace(/\/$/, "");

/** Confidence threshold for optimistic auto-filing (docs/context.md). */
export const AUTO_FILE_MIN_CONFIDENCE = 0.6;

export class ApiFailure extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 20_000): Promise<{ result: T; warnings: string[] }> {
  // On a phone a dropped Tailscale link can leave fetch pending for minutes: give up instead.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiFailure("server_offline", "Can't reach your archive. Is the host online?");
  } finally {
    clearTimeout(timer);
  }
  let body: Envelope<T>;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    throw new ApiFailure("invalid_response", `Unexpected response (${res.status}).`);
  }
  if (!body.ok || body.result === null) {
    throw new ApiFailure(body.error?.code ?? "unknown", body.error?.message ?? "Something went wrong.");
  }
  return { result: body.result, warnings: body.warnings ?? [] };
}

const json = (data: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export const api = {
  health: () =>
    USE_MOCK
      ? fake.health()
      : request<HealthStatus>("/health", undefined, 8_000).then(({ result, warnings }) => ({
          // Older backends and an unloaded model send nulls: never let one reach the UI as a crash.
          result: {
            ...result,
            host_label: typeof result.host_label === "string" ? result.host_label : "Your PC",
            active_model: typeof result.active_model === "string" ? result.active_model : null,
            device: typeof result.device === "string" ? result.device : null,
            tokens_per_s: typeof result.tokens_per_s === "number" && Number.isFinite(result.tokens_per_s) ? result.tokens_per_s : null,
          },
          warnings,
        })),

  analyze: (file: File) => {
    if (USE_MOCK) return fake.analyze(file);
    const form = new FormData();
    form.append("file", file);
    // The first call may load the model (backend timeout 120 s).
    return request<DocumentAnalysis>("/documents/analyze", { method: "POST", body: form }, 150_000);
  },

  file: (upload_id: string, filename: string, folder: FolderName) =>
    USE_MOCK ? fake.file(upload_id, filename, folder) : request<FiledDocument>("/documents/file", json({ upload_id, filename, folder })),

  ask: (question: string) => (USE_MOCK ? fake.ask(question) : request<SearchAnswer>("/ask", json({ question }), 150_000)),

  folders: () => (USE_MOCK ? fake.folders() : request<FolderOverview>("/folders")),

  documents: (folder?: FolderName) =>
    USE_MOCK
      ? fake.documents(folder)
      : request<DocumentList>(`/documents${folder ? `?folder=${encodeURIComponent(folder)}` : ""}`),

  fileUrl: (document_id: string) => `${API_BASE}/documents/${encodeURIComponent(document_id)}/file`,
};
