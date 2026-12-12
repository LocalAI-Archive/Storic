import { PdfPreview } from './PdfPreview';
import { ImagePreview, isImageFile } from './ImagePreview';
import { useEffect } from 'react';
import { shortSha } from '../lib/format';
import { CloseIcon, ExternalLinkIcon, FileIcon, FolderIcon } from './Icons';

export interface PdfViewerTarget {
  documentId: string;
  filename: string;
  folder: string;
  url: string;
  page?: number;
  sha256?: string;
}

interface PdfViewerModalProps {
  target: PdfViewerTarget | null;
  onClose: () => void;
}

function buildPdfSrc(rawUrl: string, page?: number): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = page && page > 0 ? `page=${Math.floor(page)}` : '';
    return parsed.toString();
  } catch {
    const base = rawUrl.split('#')[0];
    return page && page > 0 ? `${base}#page=${Math.floor(page)}` : base;
  }
}

export function PdfViewerModal({ target, onClose }: PdfViewerModalProps) {
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const previewUrl = buildPdfSrc(target.url, target.page);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Document preview: ${target.filename}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] border border-[#F2F0EC]/15 bg-[#121315] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#F2F0EC]/[0.09] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#F2F0EC]/[0.09] text-[#F2F0EC]">
              <FileIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-[#F2F0EC]">{target.filename}</p>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#BDB9B3]">
                <span className="inline-flex items-center gap-1">
                  <FolderIcon className="h-3.5 w-3.5" />
                  {target.folder}
                </span>
                {target.page ? <span>· page {target.page}</span> : null}
                {target.sha256 ? (
                  <span className="rounded-full border border-[#9CCFAE]/30 bg-[#9CCFAE]/15 px-2 py-0.5 text-[10px] font-semibold text-[#9CCFAE]">
                    SHA-256 {shortSha(target.sha256)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* The separate preview window renders PDFs only; photos are shown here at full width. */}
            {!isImageFile(target.filename) && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#F2F0EC]/25 px-3 py-1.5 text-[12.5px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
                <span>Open in tab</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#F2F0EC]/15 text-[#BDB9B3] transition-colors hover:bg-[#F2F0EC]/10 hover:text-[#F2F0EC] cursor-pointer"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          {isImageFile(target.filename)
            ? <ImagePreview key={target.url} url={target.url} filename={target.filename} />
            : <PdfPreview key={previewUrl} url={target.url} page={target.page} />}
        </div>
      </div>
    </div>
  );
}
