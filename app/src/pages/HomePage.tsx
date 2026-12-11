import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AUTO_FILE_CONFIDENCE_THRESHOLD,
  FLAT_FOLDERS,
  type DeadlineItem,
  type DocumentAnalysis,
  type DocumentListItem,
  type FiledDocument,
  type FolderName,
} from '../api/types';
import { USE_MOCK } from '../api/client';
import {
  deriveDocTitle,
  formatAmount,
  formatDocTypeLabel,
  formatShortDate,
  isPdfFile,
} from '../lib/format';
import type { PdfViewerTarget } from '../components/PdfViewerModal';
import {
  AlertIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ClockIcon,
  FileIcon,
  FolderIcon,
  SearchIcon,
  UploadIcon,
} from '../components/Icons';

export type UploadCardState =
  | { kind: 'idle' }
  | { kind: 'analyzing'; originalFilename: string }
  | {
      kind: 'auto-filed';
      analysis: DocumentAnalysis;
      filed: FiledDocument;
      warnings: string[];
      durationS: number | null;
      warrantyUntil?: string | null;
    }
  | {
      kind: 'needs-review';
      analysis: DocumentAnalysis;
      warnings: string[];
      durationS: number | null;
      fileError?: string | null;
    }
  | {
      kind: 'error';
      originalFilename: string;
      code: string;
      message: string;
    };

interface HomePageProps {
  totalDocuments: number;
  recentDocuments: DocumentListItem[];
  deadlines: DeadlineItem[];
  uploadState: UploadCardState;
  onQuickAsk: (question: string) => void;
  onUploadFile: (file: File) => void;
  onConfirmNeedsReview: (uploadId: string, filename: string, folder: FolderName) => Promise<void>;
  onUpdateFiledDocument: (
    documentId: string,
    filename: string,
    folder: FolderName
  ) => Promise<{ ok: boolean; message?: string }>;
  onOpenPdf: (target: Omit<PdfViewerTarget, 'url'>) => void;
}

export function HomePage({
  totalDocuments,
  recentDocuments,
  deadlines,
  uploadState,
  onQuickAsk,
  onUploadFile,
  onConfirmNeedsReview,
  onUpdateFiledDocument,
  onOpenPdf,
}: HomePageProps) {
  const [quickQuery, setQuickQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [dropHint, setDropHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editFilename, setEditFilename] = useState('');
  const [editFolder, setEditFolder] = useState<FolderName>('Invoices');
  const [editNotice, setEditNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [reviewFilename, setReviewFilename] = useState('');
  const [reviewFolder, setReviewFolder] = useState<FolderName>('Other');
  const [isFilingReview, setIsFilingReview] = useState(false);

  const isAnalyzing = uploadState.kind === 'analyzing';
  const stateEntityKey =
    uploadState.kind === 'auto-filed'
      ? `auto-filed:${uploadState.filed.document_id}`
      : uploadState.kind === 'needs-review'
        ? `needs-review:${uploadState.analysis.upload_id}`
        : uploadState.kind;

  useEffect(() => {
    setIsEditing(false);
    setEditNotice(null);
    if (uploadState.kind === 'auto-filed') {
      setEditFilename(uploadState.filed.filename);
      setEditFolder(uploadState.filed.folder);
    } else if (uploadState.kind === 'needs-review') {
      setReviewFilename(uploadState.analysis.suggested_filename);
      setReviewFolder(uploadState.analysis.suggested_folder);
    }
    // Only reset drawers when switching to a distinct document or card kind, not after in-place saves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateEntityKey]);

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) return;
    onQuickAsk(trimmed);
  };

  const handleSelectedFile = (file: File | undefined) => {
    if (!file || isAnalyzing) return;
    setDropHint(null);
    if (!isPdfFile(file)) {
      setDropHint('Desktop demo accepts .pdf files only.');
      return;
    }
    onUploadFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const file = e.dataTransfer.files?.[0];
    handleSelectedFile(file);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadState.kind !== 'auto-filed') return;
    setIsSavingEdit(true);
    setEditNotice(null);
    const res = await onUpdateFiledDocument(
      uploadState.filed.document_id,
      editFilename.trim() || uploadState.filed.filename,
      editFolder
    );
    setIsSavingEdit(false);
    if (res.ok) {
      setIsEditing(false);
      setEditNotice({ tone: 'ok', text: 'Updated filed location.' });
    } else {
      setEditNotice({
        tone: 'err',
        text: res.message || 'Could not update document.',
      });
    }
  };

  const handleConfirmReview = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadState.kind !== 'needs-review') return;
    setIsFilingReview(true);
    await onConfirmNeedsReview(
      uploadState.analysis.upload_id,
      reviewFilename.trim() || uploadState.analysis.suggested_filename,
      reviewFolder
    );
    setIsFilingReview(false);
  };

  const showDeadlinesCard = USE_MOCK || deadlines.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-[1148px] flex-col gap-6 px-8 xl:px-12 py-9 pb-20">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-[48px] xl:text-[60px] font-semibold leading-[1.05] tracking-[-1.8px] text-[#F2F0EC]">
          Your documents,
          <br />
          sorted locally.
        </h1>
        <p className="text-[14px] font-normal leading-[1.4] text-[#BDB9B3]">
          {totalDocuments} documents · named and sorted by your local AI
        </p>
      </header>

      {/* Quick search pill */}
      <form
        onSubmit={handleQuickSubmit}
        className="flex w-full items-center gap-3 rounded-[29px] border border-[#F2F0EC]/[0.09] bg-[#131315]/88 pl-[18px] pr-2 py-2 transition-colors focus-within:border-[#F2F0EC]/25"
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-[#8F8B86]" />
        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder='Ask your archive… e.g. "Where is my washing machine invoice?"'
          aria-label="Ask your archive"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-[#F2F0EC] placeholder-[#8F8B86] focus:outline-none"
        />
        <button
          type="submit"
          className="flex shrink-0 items-center justify-center gap-2 rounded-[20px] bg-[#F2F0EC] px-4 py-2.5 text-[14px] font-semibold leading-[1.4] text-[#121212] transition-opacity hover:opacity-90 cursor-pointer"
        >
          <ArrowUpIcon className="h-4 w-4" />
          <span>Ask</span>
        </button>
      </form>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={isAnalyzing ? -1 : 0}
        aria-disabled={isAnalyzing}
        onClick={() => {
          if (!isAnalyzing) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!isAnalyzing && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isAnalyzing) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragging(false);
          }
        }}
        onDrop={handleDrop}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed p-7 text-center transition-colors ${
          isAnalyzing
            ? 'border-[#F2F0EC]/[0.10] bg-[#131315]/75 opacity-70 cursor-wait'
            : isDragging
              ? 'border-[#D6BE96]/70 bg-[#D6BE96]/[0.08] cursor-pointer'
              : 'border-[#F2F0EC]/[0.14] bg-[#131315]/86 hover:border-[#F2F0EC]/30 cursor-pointer'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          disabled={isAnalyzing}
          className="hidden"
          onChange={(e) => {
            handleSelectedFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="flex items-center justify-center rounded-full bg-[#F2F0EC]/[0.14] p-3 text-[#F2F0EC]">
          <UploadIcon className="h-[22px] w-[22px]" />
        </div>
        <p className="text-[16px] font-semibold leading-[1.4] text-[#F2F0EC]">
          {isAnalyzing ? 'Processing PDF locally…' : 'Drop documents here'}
        </p>
        <p className="text-[13px] font-normal leading-[1.4] text-[#BDB9B3]">
          Text PDF files · analysed and auto-filed locally, nothing leaves this computer
        </p>
        {dropHint && <p className="text-[12px] font-medium text-[#D6BE96]">{dropHint}</p>}
      </div>

      {/* Content row: Auto-filed highlight + side cards */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left: Auto-filed / Needs review highlight card */}
        <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-[18px]">
          {uploadState.kind === 'idle' && (
            <div className="flex flex-col items-start gap-3 py-4 px-2">
              <div className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#F2F0EC]/20 bg-[#F2F0EC]/[0.08] px-2.5 py-1 text-[12px] font-semibold text-[#BDB9B3]">
                Ready
              </div>
              <p className="text-[15px] font-semibold text-[#F2F0EC]">
                Drop a PDF above to auto-file it locally
              </p>
              <p className="text-[13px] leading-[1.45] text-[#BDB9B3]">
                Storic extracts vendor, date, and amount with your local model, chooses a clean filename and one of the 7 folders, and files confident uploads automatically without confirmation prompts.
              </p>
            </div>
          )}

          {uploadState.kind === 'analyzing' && (
            <div className="flex items-center gap-4 py-6 px-2">
              <div className="h-9 w-9 shrink-0 animate-spin rounded-full border-2 border-[#F2F0EC]/20 border-t-[#D6BE96]" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#F2F0EC]">
                  Analysing &amp; auto-filing {uploadState.originalFilename}…
                </p>
                <p className="text-[13px] text-[#BDB9B3]">
                  Extracting text with pypdf and running local inference
                </p>
              </div>
            </div>
          )}

          {uploadState.kind === 'error' && (
            <div className="flex flex-col gap-3.5 p-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#E57373]/40 bg-[#E57373]/15 px-2.5 py-1 text-[12px] font-semibold text-[#F6B8B8]">
                  <AlertIcon className="h-3.5 w-3.5" />
                  Could not process PDF
                </span>
                <span className="truncate text-[12px] text-[#8F8B86]">
                  {uploadState.originalFilename}
                </span>
              </div>
              <p className="text-[14px] leading-[1.45] text-[#F2F0EC]">{uploadState.message}</p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-[10px] bg-[#F2F0EC] px-4 py-2.5 text-[14px] font-semibold text-[#121212] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  Choose another PDF
                </button>
              </div>
            </div>
          )}

          {uploadState.kind === 'auto-filed' && (
            <div className="flex flex-col gap-3.5">
              {/* Top pill row */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#9CCFAE]/30 bg-[#9CCFAE]/[0.14] px-2.5 py-1 text-[12px] font-semibold text-[#9CCFAE]">
                  <span className="h-2 w-2 rounded-full bg-[#9CCFAE]" />
                  Auto-filed
                </span>
                <span className="text-[13px] text-[#BDB9B3]">
                  {`1 new document · filed automatically${
                    uploadState.durationS != null ? ` in ${uploadState.durationS.toFixed(1)} s` : ''
                  }`}
                </span>
              </div>

              {/* Partial page / quality warnings if present */}
              {(uploadState.warnings.length > 0 || uploadState.analysis.quality?.status === 'yellow') && (
                <div className="rounded-[12px] border border-[#D6BE96]/35 bg-[#D6BE96]/10 px-3 py-2 text-[12px] text-[#D6BE96]">
                  {uploadState.warnings[0] ||
                    uploadState.analysis.quality?.message ||
                    `Check extracted fields (missing: ${(uploadState.analysis.quality?.missing_fields ?? []).join(', ')}).`}
                </div>
              )}

              {/* Document details row */}
              <div className="flex items-start gap-5">
                <button
                  type="button"
                  onClick={() =>
                    onOpenPdf({
                      documentId: uploadState.filed.document_id,
                      filename: uploadState.filed.filename,
                      folder: uploadState.filed.folder,
                      sha256: uploadState.filed.sha256,
                    })
                  }
                  aria-label={`Open ${uploadState.filed.filename}`}
                  className="flex h-[124px] w-[96px] shrink-0 items-center justify-center rounded-[10px] bg-[#F2F0EC]/[0.14] text-[#BDB9B3] transition-colors hover:bg-[#F2F0EC]/20 hover:text-[#F2F0EC] cursor-pointer"
                >
                  <FileIcon className="h-8 w-8" />
                </button>

                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 text-[13px] text-[#8F8B86]">
                    <span className="truncate">{uploadState.analysis.original_filename}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 shrink-0" />
                  </div>

                  <p className="break-words text-[16px] font-semibold leading-[1.4] text-[#F2F0EC]">
                    {uploadState.filed.filename}
                  </p>

                  <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#F2F0EC]">
                    <FolderIcon className="h-[15px] w-[15px] text-[#BDB9B3]" />
                    <span>{uploadState.filed.folder}</span>
                  </div>

                  {/* Fact chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-[4px] border border-[#F2F0EC]/[0.22] px-2.5 py-1 text-[12px] font-medium text-[#F2F0EC]">
                      {formatDocTypeLabel(uploadState.analysis.doc_type)}
                    </span>
                    {formatShortDate(uploadState.analysis.date) && (
                      <span className="rounded-[4px] border border-[#F2F0EC]/[0.22] px-2.5 py-1 text-[12px] font-medium text-[#F2F0EC]">
                        {formatShortDate(uploadState.analysis.date)}
                      </span>
                    )}
                    {uploadState.analysis.sender && (
                      <span className="rounded-[4px] border border-[#F2F0EC]/[0.22] px-2.5 py-1 text-[12px] font-medium text-[#F2F0EC]">
                        {uploadState.analysis.sender}
                      </span>
                    )}
                    {formatAmount(uploadState.analysis.amount, uploadState.analysis.currency) && (
                      <span className="rounded-[4px] border border-[#F2F0EC]/[0.22] px-2.5 py-1 text-[12px] font-medium text-[#F2F0EC]">
                        {formatAmount(uploadState.analysis.amount, uploadState.analysis.currency)}
                      </span>
                    )}
                    {uploadState.warrantyUntil && (
                      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F2F0EC]/[0.22] px-2.5 py-1 text-[12px] font-medium text-[#D6BE96]">
                        <ClockIcon className="h-3.5 w-3.5" />
                        Warranty until {formatShortDate(uploadState.warrantyUntil)}
                      </span>
                    )}
                  </div>

                  <p className="text-[12px] leading-[1.4] text-[#BDB9B3]">
                    Why: {uploadState.analysis.reason}
                  </p>

                  {/* Confidence bar */}
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#BDB9B3]">Confidence</span>
                    <div className="h-[6px] w-[120px] overflow-hidden rounded-[3px] bg-[#F2F0EC]/30">
                      <div
                        className="h-full rounded-[3px] bg-[#D6BE96]"
                        style={{
                          width: `${Math.max(8, Math.min(100, Math.round(uploadState.analysis.confidence * 100)))}%`,
                        }}
                      />
                    </div>
                    <span className="text-[12px] font-semibold text-[#F2F0EC]">
                      {Math.round(uploadState.analysis.confidence * 100)} %
                    </span>
                  </div>
                </div>
              </div>

              {/* Inline edit drawer */}
              {isEditing ? (
                <form
                  onSubmit={handleSaveEdit}
                  className="flex flex-col gap-2.5 rounded-[14px] border border-[#F2F0EC]/15 bg-[#F2F0EC]/[0.05] p-3"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_160px]">
                    <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#8F8B86]">
                      FILENAME
                      <input
                        type="text"
                        value={editFilename}
                        onChange={(e) => setEditFilename(e.target.value)}
                        className="rounded-[8px] border border-[#F2F0EC]/20 bg-[#121315] px-2.5 py-1.5 text-[13px] font-normal text-[#F2F0EC] focus:border-[#D6BE96] focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#8F8B86]">
                      FOLDER
                      <select
                        value={editFolder}
                        onChange={(e) => setEditFolder(e.target.value as FolderName)}
                        className="rounded-[8px] border border-[#F2F0EC]/20 bg-[#121315] px-2.5 py-1.5 text-[13px] font-normal text-[#F2F0EC] focus:border-[#D6BE96] focus:outline-none"
                      >
                        {FLAT_FOLDERS.map((folderName) => (
                          <option key={folderName} value={folderName}>
                            {folderName}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={isSavingEdit}
                      className="rounded-[8px] bg-[#F2F0EC] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#121212] disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingEdit ? 'Saving…' : 'Save changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setEditNotice(null);
                      }}
                      className="rounded-[8px] border border-[#F2F0EC]/25 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#F2F0EC] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPdf({
                        documentId: uploadState.filed.document_id,
                        filename: uploadState.filed.filename,
                        folder: uploadState.filed.folder,
                        sha256: uploadState.filed.sha256,
                      })
                    }
                    className="rounded-[10px] bg-[#F2F0EC] px-4 py-2.5 text-[14px] font-semibold leading-[1.4] text-[#121212] transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    Open PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditFilename(uploadState.filed.filename);
                      setEditFolder(uploadState.filed.folder);
                      setEditNotice(null);
                      setIsEditing(true);
                    }}
                    className="rounded-[10px] border border-[#F2F0EC]/35 px-4 py-2.5 text-[14px] font-semibold leading-[1.4] text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              )}

              {editNotice && (
                <p
                  className={`text-[12px] ${
                    editNotice.tone === 'ok' ? 'text-[#9CCFAE]' : 'text-[#D6BE96]'
                  }`}
                >
                  {editNotice.text}
                </p>
              )}
            </div>
          )}

          {uploadState.kind === 'needs-review' && (
            <form onSubmit={handleConfirmReview} className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-[14px] border px-2.5 py-1 text-[12px] font-semibold ${
                    uploadState.analysis.quality?.status === 'red'
                      ? 'border-[#E57373]/40 bg-[#E57373]/15 text-[#F6B8B8]'
                      : 'border-[#D6BE96]/40 bg-[#D6BE96]/15 text-[#D6BE96]'
                  }`}
                >
                  Needs review
                </span>
                <span className="text-[13px] text-[#BDB9B3]">
                  Confidence {Math.round(uploadState.analysis.confidence * 100)} % (below{' '}
                  {Math.round(AUTO_FILE_CONFIDENCE_THRESHOLD * 100)} % auto-file threshold)
                </span>
              </div>

              {uploadState.fileError && (
                <div className="rounded-[12px] border border-[#E57373]/40 bg-[#E57373]/15 px-3 py-2 text-[12.5px] text-[#F6B8B8]">
                  {uploadState.fileError}
                </div>
              )}

              <p className="text-[13px] leading-[1.45] text-[#BDB9B3]">
                {uploadState.analysis.quality?.message ||
                  uploadState.warnings[0] ||
                  'Storic paused auto-filing because confidence is low. Review the name and folder below.'}
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_160px]">
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#8F8B86]">
                  FILENAME
                  <input
                    type="text"
                    value={reviewFilename}
                    onChange={(e) => setReviewFilename(e.target.value)}
                    className="rounded-[8px] border border-[#F2F0EC]/20 bg-[#121315] px-2.5 py-1.5 text-[13px] font-normal text-[#F2F0EC] focus:border-[#D6BE96] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#8F8B86]">
                  FOLDER
                  <select
                    value={reviewFolder}
                    onChange={(e) => setReviewFolder(e.target.value as FolderName)}
                    className="rounded-[8px] border border-[#F2F0EC]/20 bg-[#121315] px-2.5 py-1.5 text-[13px] font-normal text-[#F2F0EC] focus:border-[#D6BE96] focus:outline-none"
                  >
                    {FLAT_FOLDERS.map((folderName) => (
                      <option key={folderName} value={folderName}>
                        {folderName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  disabled={isFilingReview || uploadState.analysis.quality?.status === 'red'}
                  className="rounded-[10px] bg-[#F2F0EC] px-4 py-2.5 text-[14px] font-semibold text-[#121212] disabled:opacity-40 cursor-pointer"
                >
                  {isFilingReview ? 'Filing…' : 'File document'}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-[10px] border border-[#F2F0EC]/35 px-4 py-2.5 text-[14px] font-semibold text-[#F2F0EC] hover:bg-[#F2F0EC]/10 cursor-pointer"
                >
                  Upload another
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Right column: Recently filed + Upcoming deadlines (when populated or mock) */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-5 flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold leading-[1.4] text-[#F2F0EC]">
              Recently filed
            </h2>
            {recentDocuments.length === 0 ? (
              <p className="text-[13px] text-[#8F8B86]">
                No filed documents yet. Drop a text PDF above to start.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {recentDocuments.slice(0, 4).map((doc) => (
                  <button
                    key={doc.document_id}
                    type="button"
                    onClick={() =>
                      onOpenPdf({
                        documentId: doc.document_id,
                        filename: doc.filename,
                        folder: doc.folder,
                        sha256: doc.sha256,
                      })
                    }
                    className="flex w-full items-start gap-2.5 rounded-[10px] p-1 -m-1 text-left transition-colors hover:bg-[#F2F0EC]/[0.06] cursor-pointer"
                  >
                    <FileIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#BDB9B3]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium leading-[1.4] text-[#F2F0EC]">
                        {doc.filename}
                      </p>
                      <p className="truncate text-[12px] leading-[1.4] text-[#BDB9B3]">
                        {doc.folder} · {doc.added_label || formatShortDate(doc.date) || deriveDocTitle(doc.filename, doc.title)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {showDeadlinesCard && (
            <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold leading-[1.4] text-[#F2F0EC]">
                  Upcoming deadlines
                </h2>
                {USE_MOCK && (
                  <span className="rounded-full border border-[#F2F0EC]/15 bg-[#F2F0EC]/[0.06] px-2 py-0.5 text-[10px] font-semibold text-[#8F8B86]">
                    Sample
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {deadlines.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!item.document_id}
                    onClick={() => {
                      const doc = recentDocuments.find((d) => d.document_id === item.document_id);
                      if (doc) {
                        onOpenPdf({
                          documentId: doc.document_id,
                          filename: doc.filename,
                          folder: doc.folder,
                          sha256: doc.sha256,
                        });
                      }
                    }}
                    className="flex w-full items-center gap-2.5 text-left disabled:cursor-default cursor-pointer"
                  >
                    <ClockIcon className="h-4 w-4 shrink-0 text-[#D6BE96]" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#F2F0EC]">
                      {item.title}
                    </span>
                    <span className="shrink-0 text-[12px] font-semibold text-[#D6BE96]">
                      {formatShortDate(item.due_date)}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
