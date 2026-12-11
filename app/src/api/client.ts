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

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function validateLoopbackBaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !LOOPBACK_HOSTS.has(parsed.hostname)) {
      throw new Error(`Non-loopback API URL blocked: ${rawUrl}`);
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Non-loopback')) {
      throw err;
    }
    throw new Error(`Invalid VITE_API_BASE_URL: ${rawUrl}`);
  }
}

export const API_BASE_URL = validateLoopbackBaseUrl(RAW_BASE_URL);

const DEFAULT_ERROR_MESSAGES: Record<string, string> = {
  server_offline: 'Local AI server not reachable. Is Lemonade running?',
  invalid_input: "Attic couldn't read this PDF. Upload an unlocked PDF with selectable text.",
  invalid_response: 'Unclear answer, please try again.',
  timeout: 'This is taking too long. Check if the local model is still loading.',
  not_fileable: 'Analyze the document again before filing it.',
  search_error: "Attic couldn't search the archive. Try again.",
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

async function fetchEnvelope<T>(path: string, init: RequestInit, timeoutMs: number): Promise<ApiEnvelope<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (!response.ok) {
        return makeClientError<T>(
          response.status === 422 ? 'invalid_input' : 'server_offline',
          `Backend returned HTTP ${response.status}.`
        );
      }
      return makeClientError<T>('invalid_response');
    }

    const data = (await response.json()) as Partial<ApiEnvelope<T>>;
    if (typeof data.ok === 'boolean') {
      return {
        ok: data.ok,
        result: (data.result ?? null) as T | null,
        warnings: Array.isArray(data.warnings) ? data.warnings : [],
        meta: data.meta ?? {},
        error: data.error ?? null,
      };
    }

    return makeClientError<T>('invalid_response');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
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
  return fetchEnvelope<DocumentAnalysis>('/documents/analyze', { method: 'POST', body }, 120_000);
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

export async function askArchive(question: string): Promise<ApiEnvelope<SearchAnswer>> {
  if (USE_MOCK) return mockAskArchive(question);
  return fetchEnvelope<SearchAnswer>(
    '/ask',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    },
    120_000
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
  if (!res.ok && (res.error?.code === 'server_offline' || res.error?.code === 'invalid_response')) {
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
    if (fileUrl.startsWith('/api/')) {
      return `${API_BASE_URL}${fileUrl.slice(4)}`;
    }
    if (fileUrl.startsWith('/')) {
      const origin = new URL(API_BASE_URL).origin;
      return `${origin}${fileUrl}`;
    }
  }
  return `${API_BASE_URL}/documents/${encodeURIComponent(documentId)}/file`;
}
