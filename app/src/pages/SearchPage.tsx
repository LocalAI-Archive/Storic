import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FolderName, SearchSource } from '../api/types';
import type { PdfViewerTarget } from '../components/PdfViewerModal';
import {
  AlertIcon,
  ArrowUpIcon,
  FileIcon,
  FolderIcon,
  SparkIcon,
} from '../components/Icons';

export interface SearchTurn {
  id: string;
  question: string;
  answer: string | null;
  sources: SearchSource[];
  durationS?: number | null;
  error?: string | null;
}

interface SearchPageProps {
  turns: SearchTurn[];
  isAsking: boolean;
  onAsk: (question: string) => Promise<void>;
  onOpenPdf: (target: Omit<PdfViewerTarget, 'url'>) => void;
  onShowInFolder: (folder: FolderName, documentId: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'I bought a washing machine about a year ago and it broke. Can you find the invoice?',
  'How much was my Vodafone internet bill in November?',
  'Find my car insurance policy renewal.',
];

export function SearchPage({
  turns,
  isAsking,
  onAsk,
  onOpenPdf,
  onShowInFolder,
}: SearchPageProps) {
  const [input, setInput] = useState('');
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, isAsking]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || isAsking) return;
    setInput('');
    await onAsk(q);
  };

  return (
    <div className="relative flex h-full w-full flex-col">
      {/* Scrollable conversation */}
      <div className="mask-scroll-bottom-lg flex-1 overflow-y-auto px-8 xl:px-12 pt-9 pb-44">
        <div className="mx-auto flex w-full max-w-[1052px] flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h1 className="text-[48px] xl:text-[60px] font-semibold leading-[1.05] tracking-[-1.8px] text-[#F2F0EC]">
              Ask anything.
              <br />
              Find the source.
            </h1>
            <p className="text-[14px] font-normal leading-[1.4] text-[#BDB9B3]">
              Answers come only from your own documents, with the source.
            </p>
          </header>

          {turns.length === 0 && !isAsking && (
            <div className="mt-2 flex flex-col gap-3 rounded-[24px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6">
              <p className="text-[13px] font-semibold tracking-[0.4px] text-[#8F8B86]">
                TRY ASKING YOUR LOCAL ARCHIVE
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={isAsking}
                    onClick={() => {
                      void onAsk(sample);
                    }}
                    className="rounded-[14px] border border-[#F2F0EC]/15 bg-[#F2F0EC]/[0.07] px-3.5 py-2 text-left text-[13px] text-[#F2F0EC] transition-colors hover:border-[#D6BE96]/50 hover:bg-[#F2F0EC]/[0.12] disabled:opacity-50 cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-6">
            {turns.map((turn) => {
              const primarySource = turn.sources[0];
              const otherSources = turn.sources.slice(1);
              const isTurnPending = turn.answer === null && !turn.error;

              return (
                <div key={turn.id} className="flex flex-col gap-5">
                  {/* Question bubble */}
                  <div className="flex w-full justify-end">
                    <div className="max-w-[520px] rounded-[20px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC] px-4 py-3 text-[15px] leading-[1.4] text-[#121212]">
                      {turn.question}
                    </div>
                  </div>

                  {/* Answer block */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2F0EC]/[0.14] text-[#F2F0EC]">
                      {isTurnPending ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#F2F0EC]/30 border-t-[#D6BE96]" />
                      ) : (
                        <SparkIcon className="h-4 w-4" />
                      )}
                    </div>

                    <div className="flex min-w-0 max-w-[780px] flex-1 flex-col gap-3.5">
                      {turn.error ? (
                        <div className="flex items-start gap-2 rounded-[16px] border border-[#E57373]/40 bg-[#E57373]/15 px-4 py-3 text-[14px] text-[#F6B8B8]">
                          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{turn.error}</span>
                        </div>
                      ) : isTurnPending ? (
                        <p className="pt-1 text-[14px] text-[#BDB9B3]">
                          Searching archive passages locally…
                        </p>
                      ) : (
                        <>
                          {turn.answer && (
                            <p className="text-[15px] leading-[1.45] text-[#F2F0EC]">
                              {turn.answer}
                              {turn.durationS != null ? (
                                <span className="ml-2 text-[12px] text-[#8F8B86]">
                                  ({turn.durationS.toFixed(1)} s)
                                </span>
                              ) : null}
                            </p>
                          )}

                          {primarySource && (
                            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/88 p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPdf({
                                    documentId: primarySource.document_id,
                                    filename: primarySource.filename,
                                    folder: primarySource.folder,
                                    page: primarySource.page,
                                  })
                                }
                                aria-label={`Open ${primarySource.filename}`}
                                className="flex h-[92px] w-[72px] shrink-0 items-center justify-center rounded-[12px] bg-[#F2F0EC]/[0.14] text-[#BDB9B3] transition-colors hover:bg-[#F2F0EC]/20 hover:text-[#F2F0EC] cursor-pointer"
                              >
                                <FileIcon className="h-6 w-6" />
                              </button>

                              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <p className="text-[11px] font-semibold tracking-[0.88px] text-[#8F8B86]">
                                  SOURCE
                                </p>
                                <p className="break-words text-[14px] font-semibold leading-[1.4] text-[#F2F0EC]">
                                  {primarySource.filename}
                                </p>
                                <div className="flex items-center gap-1.5 text-[12px] text-[#BDB9B3]">
                                  <FolderIcon className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {primarySource.folder} · page {primarySource.page}
                                  </span>
                                </div>

                                <div className="rounded-[12px] bg-[#F2F0EC]/[0.14] px-2.5 py-2 text-[12px] leading-[1.4] text-[#F2F0EC]">
                                  {primarySource.snippet}
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenPdf({
                                        documentId: primarySource.document_id,
                                        filename: primarySource.filename,
                                        folder: primarySource.folder,
                                        page: primarySource.page,
                                      })
                                    }
                                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#F2F0EC] px-3 py-[7px] text-[13px] font-semibold text-[#121212] transition-opacity hover:opacity-90 cursor-pointer"
                                  >
                                    <FileIcon className="h-4 w-4" />
                                    <span>Open</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onShowInFolder(primarySource.folder, primarySource.document_id)
                                    }
                                    className="inline-flex items-center gap-2 rounded-[12px] border border-[#F2F0EC]/35 px-3 py-[7px] text-[13px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10 cursor-pointer"
                                  >
                                    <FolderIcon className="h-4 w-4" />
                                    <span>Show in folder</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {otherSources.length > 0 && (
                            <div className="flex flex-col gap-2">
                              <p className="text-[13px] font-semibold text-[#BDB9B3]">
                                Other matches
                              </p>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {otherSources.map((src, idx) => (
                                  <button
                                    key={`${src.document_id}-${src.page}-${idx}`}
                                    type="button"
                                    onClick={() =>
                                      onOpenPdf({
                                        documentId: src.document_id,
                                        filename: src.filename,
                                        folder: src.folder,
                                        page: src.page,
                                      })
                                    }
                                    className="flex items-center gap-2.5 rounded-[12px] border border-[#F2F0EC]/[0.09] bg-[#131315]/88 p-3 text-left transition-colors hover:border-[#F2F0EC]/25 cursor-pointer"
                                  >
                                    <FileIcon className="h-[18px] w-[18px] shrink-0 text-[#BDB9B3]" />
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[13px] font-medium text-[#F2F0EC]">
                                        {src.filename}
                                      </p>
                                      <p className="truncate text-[12px] text-[#BDB9B3]">
                                        {src.folder} · page {src.page} · {Math.round(src.score * 100)} % match
                                      </p>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <div ref={bottomAnchorRef} />
          </div>
        </div>
      </div>

      {/* Floating bottom follow-up input */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-8 xl:px-12 pb-6 pt-12">
        <form
          onSubmit={handleSubmit}
          className="pointer-events-auto mx-auto flex h-[58px] w-full max-w-[1052px] items-center gap-3 rounded-[29px] border border-[#F2F0EC]/[0.09] bg-[#111111]/90 pl-[18px] pr-2 py-2 shadow-2xl backdrop-blur-md transition-colors focus-within:border-[#F2F0EC]/25"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask a follow-up… e.g. "When does the warranty end?"'
            aria-label="Ask a follow-up"
            disabled={isAsking}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-[#F2F0EC] placeholder-[#8F8B86] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isAsking || !input.trim()}
            className="flex shrink-0 items-center justify-center gap-2 rounded-[20px] bg-[#F2F0EC] px-4 py-2.5 text-[14px] font-semibold text-[#121212] transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
          >
            <ArrowUpIcon className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
