import {
  type ApiEnvelope,
  type DocumentAnalysis,
  type DocumentListItem,
  type DocumentListResult,
  type FileDocumentRequest,
  type FiledDocument,
  type FolderName,
  type FolderOverview,
  type HealthStatus,
  type SearchAnswer,
} from './types';
import {
  mockAnalyzeDocument,
  mockFileDocument,
  mockGetDocumentFileUrl,
  mockGetHealth,
  mockListDocuments,
  mockListFolders,
  mockAskArchive,
  mockUpdateDocument,
} from '../mocks/fakeApi';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api';
const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function validateLoopbackBaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      !LOOPBACK_HOSTS.has(parsed.hostname) ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) {
      throw new Error(`Non-loopback or unsafe API URL blocked: ${rawUrl}`);
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch (err) {
    if (USE_MOCK) {
      return DEFAULT_API_BASE_URL;
    }
    if (err instanceof Error && err.message.startsWith('Non-loopback')) {
      throw err;
    }
    throw new Error(`Invalid VITE_API_BASE_URL: ${rawUrl}`);
  }
}

export const API_BASE_URL = validateLoopbackBaseUrl(RAW_BASE_URL);

const DEFAULT_ERROR_MESSAGES: Record<string, string> = {
  server_offline: 'Local AI server not reachable. Is Lemonade running?',
  model_not_found: 'Model missing: check the configured model in Lemonade.',
  invalid_input: "Storic couldn't read this PDF. Upload an unlocked PDF with selectable text.",
  invalid_response: 'Unclear answer, please try again.',
  timeout: 'This is taking too long. Check if the local model is still loading.',
  file_error: 'Could not access the file. Check the archive and try again.',
  not_fileable: 'Analyze the document again before filing it.',
  search_error: "Storic couldn't search the archive. Try again.",
  server_error: 'The local backend encountered an internal error. Try again.',
  not_supported: 'This operation is not yet enabled on the backend API.',
};

function makeClientError<T>(code: string, message?: string): ApiEnvelope<T> {
  return {
    ok: false,
    result: null,
    warnings: [],
    meta: {},
    error: {
      code,
      message: message || DEFAULT_ERROR_MESSAGES[code] || 'Unexpected backend error.',
    },
  };
}

function mapHttpStatusError<T>(status: number): ApiEnvelope<T> {
  if (status === 404 || status === 405) {
    return makeClientError<T>('not_supported');
  }
  if (status === 413) {
    return makeClientError<T>('invalid_input', 'PDF exceeds the backend upload size limit.');
  }
  if (status === 422) {
    return makeClientError<T>('invalid_input');
  }
  if (status === 408 || status === 504) {
    return makeClientError<T>('timeout');
  }
  if (status >= 500) {
    return makeClientError<T>('server_error', `Backend returned HTTP ${status}.`);
  }
  return makeClientError<T>('invalid_response', `Backend returned HTTP ${status}.`);
}

async function fetchEnvelope<T>(
  path: string,
  init: RequestInit,
  timeoutMs: number
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      redirect: 'error',
      credentials: 'omit',
      signal: init.signal ? AbortSignal.any([controller.signal, init.signal]) : controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return !response.ok
        ? mapHttpStatusError<T>(response.status)
        : makeClientError<T>('invalid_response');
    }

    let data: Partial<ApiEnvelope<T>>;
    try {
      data = (await response.json()) as Partial<ApiEnvelope<T>>;
    } catch {
      return makeClientError<T>('invalid_response');
    }

    if (typeof data.ok === 'boolean') {
      return {
        ok: data.ok,
        result: (data.result ?? null) as T | null,
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
        meta: data.meta ?? {},
        error: data.error ?? null,
      };
    }

    if (!response.ok) {
      return mapHttpStatusError<T>(response.status);
    }

    return makeClientError<T>('invalid_response');
  } catch (err) {
    if ((err instanceof Error || err instanceof DOMException) && err.name === 'AbortError') {
      return makeClientError<T>('timeout');
    }
    return makeClientError<T>('server_offline', 'Backend API is not reachable on loopback.');
  } finally {
    window.clearTimeout(timer);
  }
}

export async function getHealth(): Promise<ApiEnvelope<HealthStatus>> {
  if (USE_MOCK) return mockGetHealth();
  return fetchEnvelope<HealthStatus>('/health', { method: 'GET' }, 8_000);
}

export async function analyzeDocument(file: File): Promise<ApiEnvelope<DocumentAnalysis>> {
  if (USE_MOCK) return mockAnalyzeDocument(file);
  const body = new FormData();
  body.append('file', file);
  return fetchEnvelope<DocumentAnalysis>('/documents/analyze', { method: 'POST', body }, 150_000);
}

export async function fileDocument(payload: FileDocumentRequest): Promise<ApiEnvelope<FiledDocument>> {
  if (USE_MOCK) return mockFileDocument(payload);
  return fetchEnvelope<FiledDocument>(
    '/documents/file',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    30_000
  );
}

export async function askArchive(
  question: string,
  context: { previous_question?: string; previous_document_ids?: string[]; document_id?: string } = {},
  signal?: AbortSignal
): Promise<ApiEnvelope<SearchAnswer>> {
  if (USE_MOCK) return mockAskArchive(question);
  return fetchEnvelope<SearchAnswer>(
    '/ask',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, ...context }),
      signal,
    },
    180_000
  );
}

export async function listFolders(): Promise<ApiEnvelope<FolderOverview>> {
  if (USE_MOCK) return mockListFolders();
  return fetchEnvelope<FolderOverview>('/folders', { method: 'GET' }, 10_000);
}

export async function listDocuments(folder?: FolderName): Promise<ApiEnvelope<DocumentListResult>> {
  if (USE_MOCK) return mockListDocuments(folder);
  const query = folder ? `?folder=${encodeURIComponent(folder)}` : '';
  return fetchEnvelope<DocumentListResult>(`/documents${query}`, { method: 'GET' }, 10_000);
}

export async function updateDocumentMetadata(
  documentId: string,
  filename: string,
  folder: FolderName
): Promise<ApiEnvelope<DocumentListItem>> {
  if (USE_MOCK) return mockUpdateDocument(documentId, filename, folder);
  const res = await fetchEnvelope<DocumentListItem>(
    `/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, folder }),
    },
    15_000
  );
  if (!res.ok && res.error?.code === 'not_supported') {
    return makeClientError<DocumentListItem>(
      'not_supported',
      'Post-filing rename/move is not yet enabled on the backend API.'
    );
  }
  return res;
}

export function getDocumentFileUrl(documentId: string, fileUrl?: string | null): string {
  if (USE_MOCK) return mockGetDocumentFileUrl(documentId);
  if (fileUrl) {
    try {
      const apiOrigin = new URL(API_BASE_URL).origin;
      const resolved = new URL(fileUrl, apiOrigin);
      if (resolved.origin === apiOrigin && resolved.pathname.startsWith('/api/documents/')) {
        return resolved.toString();
      }
    } catch {
      // Ignore malformed path and fall back to canonical endpoint below.
    }
  }
  return `${API_BASE_URL}/documents/${encodeURIComponent(documentId)}/file`;
}
