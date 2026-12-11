import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { DocumentListItem, FolderName } from '../api/types';
import {
  deriveDocTitle,
  formatAmount,
  formatDocTypeLabel,
  formatShortDate,
  isPdfFile,
  shortSha,
} from '../lib/format';
import { FlyingShard } from '../components/FlyingShard';
import {
  DOC_SHARD_STARTS,
  FOLDER_SHARD_STARTS,
  GALAXY_DURATION,
  GALAXY_EASE,
} from '../components/GalaxyBackground';
import { GlassShardIcon } from '../components/GlassShardIcon';
import { SearchIcon } from '../components/Icons';
import type { PdfViewerTarget } from '../components/PdfViewerModal';

interface FoldersPageProps {
  folder: FolderName;
  folderCount: number;
  documents: DocumentListItem[];
  selectedDocId: string | null;
  isUploading: boolean;
  animateEntry?: boolean;
  onSelectDoc: (documentId: string) => void;
  onOpenPdf: (target: Omit<PdfViewerTarget, 'url'>) => void;
  onAskAboutDoc: (doc: DocumentListItem) => void;
  onUploadFile: (file: File) => void;
}

type SortOrder = 'newest' | 'oldest' | 'name';

export function FoldersPage({
  folder,
  folderCount,
  documents,
  selectedDocId,
  isUploading,
  animateEntry = true,
  onSelectDoc,
  onOpenPdf,
  onAskAboutDoc,
  onUploadFile,
}: FoldersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [entrySettled, setEntrySettled] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setEntrySettled(true), 60);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    setSearchQuery('');
    setActiveFilter('all');
  }, [folder]);

  const folderDocs = useMemo(
    () => documents.filter((doc) => doc.folder === folder),
    [documents, folder]
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const doc of folderDocs) {
      if (doc.date && /^\d{4}/.test(doc.date)) {
        set.add(doc.date.slice(0, 4));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [folderDocs]);

  const hasWarrantyDocs = useMemo(
    () => folderDocs.some((doc) => Boolean(doc.warranty_until)),
    [folderDocs]
  );

  const totalAmount = useMemo(() => {
    let sum = 0;
    let count = 0;
    for (const doc of folderDocs) {
      if (typeof doc.amount === 'number' && !Number.isNaN(doc.amount)) {
        sum += doc.amount;
        count += 1;
      }
    }
    return count > 0 ? sum : null;
  }, [folderDocs]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = folderDocs.filter((doc) => {
      if (activeFilter === 'warranty' && !doc.warranty_until) return false;
      if (/^\d{4}$/.test(activeFilter) && !(doc.date || '').startsWith(activeFilter)) {
        return false;
      }
      if (!q) return true;
      const hay = `${doc.filename} ${doc.sender ?? ''} ${doc.title ?? ''} ${doc.summary ?? ''}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'name') {
        return a.filename.localeCompare(b.filename);
      }
      const da = a.date || '';
      const db = b.date || '';
      return sortOrder === 'newest' ? db.localeCompare(da) : da.localeCompare(db);
    });
  }, [folderDocs, searchQuery, activeFilter, sortOrder]);

  const selectedDoc = useMemo(() => {
    return (
      filteredDocs.find((d) => d.document_id === selectedDocId) ??
      folderDocs.find((d) => d.document_id === selectedDocId) ??
      filteredDocs[0] ??
      null
    );
  }, [filteredDocs, folderDocs, selectedDocId]);

  const cycleSort = () => {
    setSortOrder((prev) =>
      prev === 'newest' ? 'oldest' : prev === 'oldest' ? 'name' : 'newest'
    );
  };

  const sortLabel =
    sortOrder === 'newest' ? 'Sort: Newest' : sortOrder === 'oldest' ? 'Sort: Oldest' : 'Sort: Name';

  const displayedCount = Math.max(folderCount, folderDocs.length);
  const formattedTotal = totalAmount !== null ? formatAmount(totalAmount, 'EUR') : null;
  const folderStart = FOLDER_SHARD_STARTS[folder];
  const shouldFlyShards = animateEntry && !entrySettled;

  // Phase 3: surface cards and text fade in smoothly as flying shards arrive in their slots.
  const fadeIn = (step = 0) =>
    animateEntry
      ? {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.32,
            delay: 0.42 + Math.min(0.24, step * 0.03),
            ease: GALAXY_EASE,
          },
        }
      : {};

  return (
    <div className="mx-auto flex w-full max-w-[1148px] flex-col gap-5 px-8 xl:px-12 pt-9 pb-20">
      {/* Header row */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <FlyingShard
            from={{ x: folderStart.x, y: folderStart.y, rotate: folderStart.rotate, scale: 0.074 }}
            enabled={shouldFlyShards}
            duration={GALAXY_DURATION}
          >
            <GlassShardIcon variant={folder} size={42} />
          </FlyingShard>
          <motion.div className="flex flex-col gap-0.5" {...fadeIn(0)}>
            <h1 className="text-[36px] xl:text-[38px] font-bold leading-[1.15] tracking-[-0.76px] text-[#F2F0EC]">
              {folder}
            </h1>
            <p className="text-[14px] font-normal leading-[1.4] text-[#BDB9B3]">
              {displayedCount} document{displayedCount === 1 ? '' : 's'}
              {formattedTotal ? ` · ${formattedTotal}` : ''} · sorted{' '}
              {sortOrder === 'newest' ? 'newest first' : sortOrder === 'oldest' ? 'oldest first' : 'by name'}
            </p>
          </motion.div>
        </div>

        <motion.div className="flex items-center gap-2.5" {...fadeIn(0)}>
          <button
            type="button"
            onClick={cycleSort}
            className="rounded-[10px] border border-[#F2F0EC]/30 px-4 py-[9px] text-[13px] font-semibold leading-[1.2] text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10 cursor-pointer"
          >
            {sortLabel}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && isPdfFile(file)) {
                onUploadFile(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-[10px] bg-[#F2F0EC] px-4 py-[9px] text-[13px] font-semibold leading-[1.2] text-[#121212] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? 'Analysing…' : '+ Upload PDF'}
          </button>
        </motion.div>
      </header>

      {/* Toolbar */}
      <motion.div className="flex flex-wrap items-center justify-between gap-3" {...fadeIn(1)}>
        <label className="flex h-[38px] w-full sm:w-[340px] items-center gap-2 rounded-full border border-[#F2F0EC]/[0.09] bg-[#111111]/72 px-3.5 backdrop-blur-md">
          <SearchIcon className="h-3.5 w-3.5 shrink-0 text-[#BDB9B3]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search in ${folder}...`}
            aria-label={`Search in ${folder}`}
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[#F2F0EC] placeholder-[#BDB9B3] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#F2F0EC] text-[#121212]'
                : 'border border-[#F2F0EC]/[0.09] bg-[#111111]/65 text-[#BDB9B3] hover:text-[#F2F0EC]'
            }`}
          >
            All ({displayedCount})
          </button>

          {hasWarrantyDocs && (
            <button
              type="button"
              onClick={() => setActiveFilter('warranty')}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                activeFilter === 'warranty'
                  ? 'bg-[#F2F0EC] text-[#121212]'
                  : 'border border-[#F2F0EC]/[0.09] bg-[#111111]/65 text-[#BDB9B3] hover:text-[#F2F0EC]'
              }`}
            >
              Warranty
            </button>
          )}

          {years.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => setActiveFilter(year)}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                activeFilter === year
                  ? 'bg-[#F2F0EC] text-[#121212]'
                  : 'border border-[#F2F0EC]/[0.09] bg-[#111111]/65 text-[#BDB9B3] hover:text-[#F2F0EC]'
              }`}
            >
              {year}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Master-Detail row */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_336px]">
        {/* Document list */}
        <div className="flex flex-col gap-3">
          {filteredDocs.length === 0 ? (
            <motion.div
              {...fadeIn(1)}
              className="rounded-[20px] border border-[#F2F0EC]/[0.09] bg-[#111111]/72 p-6 text-[13px] text-[#BDB9B3] backdrop-blur-md"
            >
              No documents match the current filter in {folder}.
            </motion.div>
          ) : (
            filteredDocs.map((doc, idx) => {
              const isSelected = selectedDoc?.document_id === doc.document_id;
              const formattedPrice = formatAmount(doc.amount, doc.currency);
              const docStart = DOC_SHARD_STARTS[idx % DOC_SHARD_STARTS.length];
              return (
                <button
                  key={doc.document_id}
                  type="button"
                  onClick={() => onSelectDoc(doc.document_id)}
                  className="group relative flex min-h-[74px] w-full items-center justify-between gap-4 rounded-[20px] px-[18px] py-3 text-left cursor-pointer"
                >
                  <motion.span
                    aria-hidden="true"
                    {...fadeIn(idx + 1)}
                    className={`pointer-events-none absolute inset-0 rounded-[20px] border backdrop-blur-md transition-colors ${
                      isSelected
                        ? 'border-[#F2F0EC]/25 bg-[#F2F0EC]/[0.10]'
                        : 'border-[#F2F0EC]/[0.09] bg-[#111111]/72 group-hover:border-[#F2F0EC]/20'
                    }`}
                  />

                  <div className="relative z-10 flex min-w-0 flex-1 items-center gap-4">
                    <FlyingShard
                      from={{ x: docStart.x, y: docStart.y, rotate: docStart.rotate, scale: 0.074 }}
                      enabled={shouldFlyShards}
                      delay={Math.min(0.12, idx * 0.02)}
                      duration={GALAXY_DURATION}
                    >
                      <GlassShardIcon variant="document" size={38} selected={isSelected} docIndex={idx} />
                    </FlyingShard>
                    <motion.div className="min-w-0 flex-1" {...fadeIn(idx + 1)}>
                      <p className="truncate text-[14px] font-semibold leading-[1.25] text-[#F2F0EC]">
                        {deriveDocTitle(doc.filename, doc.title)}
                      </p>
                      <p className="truncate text-[12px] leading-[1.3] text-[#BDB9B3]">
                        {doc.filename}
                        {doc.pages ? ` · ${doc.pages} p.` : ''}
                      </p>
                    </motion.div>
                  </div>

                  <motion.div
                    className="relative z-10 flex shrink-0 items-center gap-2.5"
                    {...fadeIn(idx + 1)}
                  >
                    <div className="flex flex-col items-end gap-0.5">
                      {formattedPrice && (
                        <span className="text-[13.5px] font-semibold leading-[1.2] text-[#F2F0EC]">
                          {formattedPrice}
                        </span>
                      )}
                      {doc.warranty_until && (
                        <span className="rounded-full border border-[#D6BE96]/35 bg-[#D6BE96]/15 px-[7px] py-[2px] text-[9.5px] font-semibold text-[#D6BE96]">
                          Warranty
                        </span>
                      )}
                    </div>
                    <span className="text-[18px] leading-none text-[#F2F0EC]/40">›</span>
                  </motion.div>
                </button>
              );
            })
          )}
        </div>

        {/* Sticky Inspector card */}
        <motion.aside
          {...fadeIn(2)}
          className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#111111]/78 p-[22px] backdrop-blur-md flex flex-col gap-3.5 xl:sticky xl:top-4"
        >
          {selectedDoc ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#BDB9B3]">
                  Selected {folder === 'Invoices' ? 'invoice' : 'document'}
                </span>
                {selectedDoc.sha256 && (
                  <span className="rounded-full border border-[#9CCFAE]/25 bg-[#9CCFAE]/15 px-2 py-[3px] text-[10px] font-semibold text-[#9CCFAE]">
                    SHA-256 verified
                  </span>
                )}
              </div>

              {/* PDF preview box */}
              <button
                type="button"
                onClick={() =>
                  onOpenPdf({
                    documentId: selectedDoc.document_id,
                    filename: selectedDoc.filename,
                    folder: selectedDoc.folder,
                    sha256: selectedDoc.sha256,
                  })
                }
                className="flex h-[132px] w-full flex-col justify-between rounded-[14px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] p-4 text-left transition-colors hover:border-[#F2F0EC]/25 cursor-pointer"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="h-[6px] w-[156px] rounded-[3px] bg-[#F2F0EC]/20" />
                  <div className="h-[6px] w-[220px] rounded-[3px] bg-[#F2F0EC]/10" />
                  <div className="h-[6px] w-[180px] rounded-[3px] bg-[#F2F0EC]/10" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] font-semibold text-[#F2F0EC]">
                    {selectedDoc.sender || selectedDoc.folder} · {formatDocTypeLabel(selectedDoc.doc_type)}
                  </span>
                  <span className="shrink-0 rounded-[6px] bg-[#F2F0EC]/[0.08] px-2 py-[3px] text-[10px] font-semibold text-[#BDB9B3]">
                    PDF{selectedDoc.pages ? ` · ${selectedDoc.pages} pages` : ''}
                  </span>
                </div>
              </button>

              {/* Title + filename */}
              <div className="flex flex-col gap-0.5">
                <p className="text-[16px] font-semibold leading-[1.25] text-[#F2F0EC]">
                  {deriveDocTitle(selectedDoc.filename, selectedDoc.title)}
                </p>
                <p className="break-all text-[11px] leading-[1.35] text-[#8F8B86]">
                  {selectedDoc.filename}
                </p>
              </div>

              {/* Metadata rows */}
              <div className="flex flex-col divide-y divide-[#F2F0EC]/[0.06] text-[12px]">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#BDB9B3]">Sender</span>
                  <span className="font-medium text-[#F2F0EC]">{selectedDoc.sender || '—'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#BDB9B3]">Date</span>
                  <span className="font-medium text-[#F2F0EC]">
                    {formatShortDate(selectedDoc.date) || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#BDB9B3]">Amount</span>
                  <span className="font-semibold text-[#F2F0EC]">
                    {formatAmount(selectedDoc.amount, selectedDoc.currency) || '—'}
                  </span>
                </div>
                {selectedDoc.warranty_until && (
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-[#BDB9B3]">Warranty until</span>
                    <span className="font-semibold text-[#D6BE96]">
                      {formatShortDate(selectedDoc.warranty_until)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#BDB9B3]">Folder</span>
                  <span className="font-medium text-[#F2F0EC]">{selectedDoc.folder}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#BDB9B3]">SHA-256</span>
                  <span className="font-mono text-[11px] text-[#9CCFAE]">
                    {shortSha(selectedDoc.sha256)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenPdf({
                      documentId: selectedDoc.document_id,
                      filename: selectedDoc.filename,
                      folder: selectedDoc.folder,
                      sha256: selectedDoc.sha256,
                    })
                  }
                  className="h-[38px] rounded-[10px] bg-[#F2F0EC] px-3.5 text-[12.5px] font-semibold text-[#121212] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  Open PDF
                </button>
                <button
                  type="button"
                  onClick={() => onAskAboutDoc(selectedDoc)}
                  className="h-[38px] rounded-[10px] border border-[#F2F0EC]/30 px-3.5 text-[12.5px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10 cursor-pointer"
                >
                  Ask AI
                </button>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-[#8F8B86]">Select a document to inspect its metadata.</p>
          )}
        </motion.aside>
      </div>
    </div>
  );
}
