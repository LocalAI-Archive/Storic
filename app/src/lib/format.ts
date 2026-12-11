import { FLAT_FOLDERS, type DocType, type FolderName } from '../api/types';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatAmount(amount: number | null | undefined, currency?: string | null): string | null {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return null;
  const formatted = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  const symbol = !currency || currency.toUpperCase() === 'EUR' ? '€' : currency.toUpperCase();
  return `${formatted} ${symbol}`;
}

export function formatShortDate(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = match[1];
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const day = match[3];
  const month = MONTHS_SHORT[monthIdx];
  if (!month) return isoDate;
  return `${day} ${month} ${year}`;
}

export function deriveDocTitle(filename: string, explicitTitle?: string | null): string {
  if (explicitTitle && explicitTitle.trim().length > 0) {
    return explicitTitle.trim();
  }
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const withoutDate = withoutExt.replace(/^\d{4}[_-]\d{2}[_-]\d{2}[_-]?/, '');
  const parts = withoutDate.split(/[_-]+/).filter(Boolean);
  if (parts.length === 0) return withoutExt;
  // Drop leading vendor token if multiple tokens exist so the title focuses on the subject.
  const subjectParts = parts.length > 1 ? parts.slice(1) : parts;
  return subjectParts
    .map((part) => part.replace(/([a-z])([A-Z])/g, '$1 $2'))
    .join(' ');
}

export function formatDocTypeLabel(docType: DocType | string): string {
  if (!docType) return 'Document';
  return docType.charAt(0).toUpperCase() + docType.slice(1);
}

export function shortSha(sha256: string | null | undefined): string {
  if (!sha256) return 'Verified';
  return sha256.length > 10 ? `${sha256.slice(0, 8)}…` : sha256;
}

export function isValidFolderName(value: string): value is FolderName {
  return (FLAT_FOLDERS as readonly string[]).includes(value);
}

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}
