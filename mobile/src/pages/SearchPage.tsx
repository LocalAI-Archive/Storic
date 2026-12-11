import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { api, ApiFailure } from "../api/client";
import type { SearchAnswer } from "../api/types";
import iconFile18 from "../assets/figma/icon-file-18.svg";
import iconFileDark from "../assets/figma/icon-file-dark.svg";
import iconMic from "../assets/figma/icon-mic.svg";
import iconArrowUp from "../assets/figma/icon-arrow-up.svg";

type Turn =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "answer"; data: SearchAnswer }
  | { id: number; role: "error"; text: string }
  | { id: number; role: "thinking" };

const STARTERS = ["Find the invoice for my washing machine", "When does my car insurance renew?", "Show my rent contract"];
const FOLLOW_UPS = ["When does the warranty end?", "Show all invoices from this year"];

const glass = "border border-ink/9 bg-glass/78";
let nextId = 1;

// The conversation lives outside the component, so it survives switching tabs and an answer
// that arrives while another tab is open still lands in the thread.
let thread: Turn[] = [];
const listeners = new Set<() => void>();
function setThread(update: (t: Turn[]) => Turn[]) {
  thread = update(thread);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function SearchPage({ autoFocus, overlay }: { autoFocus?: boolean; overlay: HTMLElement | null }) {
  const turns = useSyncExternalStore(subscribe, () => thread);
  const setTurns = setThread;
  const [draft, setDraft] = useState("");
  const busy = turns.some((t) => t.role === "thinking");
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setDraft("");
    const thinkingId = nextId++;
    setTurns((t) => [...t, { id: nextId++, role: "user", text: q }, { id: thinkingId, role: "thinking" }]);
    try {
      const { result } = await api.ask(q);
      setTurns((t) => t.map((x) => (x.id === thinkingId ? { id: thinkingId, role: "answer", data: result } : x)));
    } catch (e) {
      const text = e instanceof ApiFailure ? e.message : "The local AI couldn't answer. Try again.";
      setTurns((t) => t.map((x) => (x.id === thinkingId ? { id: thinkingId, role: "error", text } : x)));
    }
  }

  const last = turns[turns.length - 1];

  return (
    <>
      <div className="flex flex-col gap-[18px] px-5">
        <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-1.02px] text-ink">Search</h1>

        {turns.length === 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-[1.4] text-muted">Ask your archive in plain language. The answer comes from your own documents, with the page it was found on.</p>
            <Chips items={STARTERS} onPick={ask} />
          </div>
        )}

        <AnimatePresence initial={false}>
          {turns.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
              {t.role === "user" && (
                <div className="flex justify-end">
                  <p className="max-w-[260px] rounded-[20px] border border-ink/9 bg-ink px-3.5 py-2.5 text-[15px] leading-[1.4] text-cta-text">{t.text}</p>
                </div>
              )}
              {t.role === "thinking" && (
                <div className={`flex w-fit items-center gap-1.5 rounded-[20px] px-3.5 py-3 ${glass}`}>
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="size-1.5 rounded-full bg-muted"
                      animate={{ opacity: [0.25, 1, 0.25] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                    />
                  ))}
                  <span className="ml-1 text-xs text-dim">Searching locally…</span>
                </div>
              )}
              {t.role === "error" && <p className={`max-w-[300px] rounded-[20px] px-3.5 py-2.5 text-sm leading-[1.4] text-muted ${glass}`}>{t.text}</p>}
              {t.role === "answer" && <Answer data={t.data} />}
            </motion.div>
          ))}
        </AnimatePresence>

        {last?.role === "answer" && last.data.sources.length > 0 && <Chips items={FOLLOW_UPS} onPick={ask} />}
        <div ref={endRef} />
      </div>

      {/* Floating follow-up input above the tab bar, rendered outside the scroll area */}
      {overlay && createPortal(<form
        className="absolute inset-x-0 z-20 flex items-center gap-2.5 px-4 py-2.5"
        style={{ bottom: "calc(max(16px, env(safe-area-inset-bottom)) + 76px)" }}
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
      >
        <label className={`flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[24px] px-4 ${glass}`}>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            enterKeyHint="send"
            placeholder={turns.length ? "Ask a follow-up…" : "Ask your archive…"}
            className="min-w-0 flex-1 bg-transparent text-[15px] leading-[1.4] text-ink outline-none placeholder:text-dim"
          />
          <img src={iconMic} alt="" width={18} height={18} className="opacity-60" title="Voice input coming soon" />
        </label>
        <button type="submit" disabled={!draft.trim() || busy} aria-label="Ask" className={`flex size-12 shrink-0 items-center justify-center rounded-[24px] disabled:opacity-50 ${glass}`}>
          <img src={iconArrowUp} alt="" width={22} height={22} />
        </button>
      </form>, overlay)}
    </>
  );
}

function Chips({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((c) => (
        <button key={c} type="button" onClick={() => onPick(c)} className="rounded-[18px] border border-ink/22 px-3 py-2 text-[13px] leading-[1.4] font-medium text-ink">
          {c}
        </button>
      ))}
    </div>
  );
}

function Answer({ data }: { data: SearchAnswer }) {
  return (
    <div className="flex flex-col gap-[18px]">
      <p className={`max-w-[300px] rounded-[20px] px-3.5 py-2.5 text-sm leading-[1.4] text-ink ${glass}`}>{data.answer}</p>
      {data.sources.slice(0, 2).map((s) => (
        <div key={`${s.document_id}-${s.page}`} className={`flex flex-col gap-3 rounded-[24px] p-3.5 ${glass}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded-[10px] bg-ink/14">
              <img src={iconFile18} alt="" width={18} height={18} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.4]">
              <p className="text-[13px] font-semibold break-all text-ink">{s.filename}</p>
              <p className="text-xs text-muted">
                {s.folder} · page {s.page}
              </p>
            </div>
          </div>
          <a
            href={`${api.fileUrl(s.document_id)}#page=${s.page}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-[10px] bg-ink px-3 py-2"
          >
            <img src={iconFileDark} alt="" width={16} height={16} />
            <span className="text-[13px] leading-[1.4] font-semibold text-cta-text">Open document</span>
          </a>
        </div>
      ))}
    </div>
  );
}
