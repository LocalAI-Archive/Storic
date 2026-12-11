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
  onNewChat: () => void;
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
  onNewChat,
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

                          {turn.sources.length > 0 && (
                            <details className="min-w-0 rounded-2xl border border-white/10 bg-[#18191B] text-[13px]">
                              <summary className="cursor-pointer px-4 py-3 text-[#D6BE96] hover:text-white">
                                {turn.sources.length === 1 ? '1 source' : turn.sources.length + ' sources'}
                                <span className="ml-2 break-all text-[#BDB9B3]">
                                  {turn.sources[0].filename} · p. {turn.sources[0].page}
                                </span>
                              </summary>
                              {turn.sources.map(src => (
                                <div key={src.document_id + ':' + src.page} className="border-t border-white/10 p-4">
                                  <div className="flex flex-wrap items-center gap-3">
                                    <button type="button" onClick={() => onOpenPdf({
                                      documentId: src.document_id, filename: src.filename,
                                      folder: src.folder, page: src.page,
                                    })} className="flex min-w-0 items-center gap-2 text-left hover:underline">
                                      <FileIcon className="h-4 w-4 shrink-0" />
                                      <span className="break-all">{src.filename} · p. {src.page}</span>
                                    </button>
                                    <button type="button" onClick={() => onShowInFolder(src.folder, src.document_id)}
                                      className="flex items-center gap-2 text-[#D6BE96] hover:underline">
                                      <FolderIcon className="h-4 w-4" /> Show in folder
                                    </button>
                                  </div>
                                  <blockquote className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap break-words border-l-2 border-white/15 pl-3 text-[#BDB9B3]">
                                    {src.snippet}
                                  </blockquote>
                                </div>
                              ))}
                            </details>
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
          <button type="button" onClick={() => { setInput(''); onNewChat(); }}
            className="shrink-0 cursor-pointer rounded-full border border-white/20 bg-[#18191B] px-4 py-2 text-sm font-medium hover:border-[#D6BE96]">
            + New chat
          </button>
          <input
            type="text"
            maxLength={4000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={turns.length ? 'Ask a follow-up…' : 'Ask about your documents…'}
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
