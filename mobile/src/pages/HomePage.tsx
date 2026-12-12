import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api, ApiFailure, AUTO_FILE_MIN_CONFIDENCE, USE_MOCK } from "../api/client";
import type { DocumentAnalysis, DocumentSummary, FiledDocument, FolderName, HealthStatus } from "../api/types";
import { FOLDERS } from "../api/types";
import { MaskIcon } from "../components/MaskIcon";
import { percent, timeAgo } from "../lib/format";
import iconWifi from "../assets/figma/icon-wifi.svg";
import iconSearch from "../assets/figma/icon-search.svg";
import iconMic from "../assets/figma/icon-mic.svg";
import iconCamera from "../assets/figma/icon-camera.svg";
import dotGreen from "../assets/figma/dot-green.svg";
import iconFile from "../assets/figma/icon-file.svg";
import iconFolder from "../assets/figma/icon-folder.svg";
import iconClock from "../assets/figma/icon-clock.svg";
import deadlinesMask from "../assets/figma/deadlines-mask.svg";
import storicLogo from "../assets/brand/storic-logo.png";

type Upload =
  | { kind: "idle" }
  | { kind: "analyzing"; name: string }
  | { kind: "filed"; analysis: DocumentAnalysis; filed: FiledDocument; at: number }
  | { kind: "review"; analysis: DocumentAnalysis }
  | { kind: "error"; message: string };

// Deadline radar is post-demo (no endpoint yet); sample cards show in mock mode only.
const SAMPLE_DEADLINES = [
  { title: "Washing machine warranty", when: "3 months left · 14 Mar 2027" },
  { title: "Car insurance renewal", when: "in 4 weeks · 01 Jan 2027" },
  { title: "Tax return 2026", when: "in 7 months · 31 Jul 2027" },
];

const glass = "border border-ink/9 bg-glass/78";

interface Props {
  health: HealthStatus | null;
  healthError: boolean;
  onAsk: () => void;
}

export function HomePage({ health, healthError, onAsk }: Props) {
  const [upload, setUpload] = useState<Upload>({ kind: "idle" });
  const [recent, setRecent] = useState<DocumentSummary[]>([]);
  const [editing, setEditing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  const loadRecent = useCallback(async () => {
    try {
      const { result } = await api.documents();
      // The backend already lists newest filings first and sends no filed_at; only the mock does.
      const sorted = result.documents.every((d) => d.filed_at)
        ? [...result.documents].sort((a, b) => b.filed_at!.localeCompare(a.filed_at!))
        : result.documents;
      setRecent(sorted.slice(0, 5));
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    setChoosing(false);
    if (f) void handleFile(f);
  }

  async function handleFile(file: File) {
    setUpload({ kind: "analyzing", name: file.name });
    try {
      const { result: analysis } = await api.analyze(file);
      // Same rule as the desktop app: any quality warning (yellow) waits for the user's review.
      const confident = analysis.confidence >= AUTO_FILE_MIN_CONFIDENCE && analysis.quality.status === "green";
      if (!confident) {
        setUpload({ kind: "review", analysis });
        return;
      }
      const { result: filed } = await api.file(analysis.upload_id, analysis.suggested_filename, analysis.suggested_folder);
      setUpload({ kind: "filed", analysis, filed, at: Date.now() });
      void loadRecent();
    } catch (e) {
      setUpload({ kind: "error", message: e instanceof ApiFailure ? e.message : "Something went wrong. Try again." });
    }
  }

  async function fileReviewed(filename: string, folder: FolderName) {
    if (upload.kind !== "review") return;
    const analysis = upload.analysis;
    try {
      const { result: filed } = await api.file(analysis.upload_id, filename, folder);
      setUpload({ kind: "filed", analysis, filed, at: Date.now() });
      setEditing(false);
      void loadRecent();
    } catch (e) {
      setUpload({ kind: "error", message: e instanceof ApiFailure ? e.message : "Could not file the document." });
    }
  }

  const online = !healthError && health?.status === "online";

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-col gap-[18px] px-5">
        {/* Header */}
        <header className="flex items-center justify-between">
          <h1>
            <img src={storicLogo} alt="Storic" width={124} height={30} className="block h-[30px] w-auto" />
          </h1>
          <div className="flex items-center gap-1.5 rounded-[14px] border border-ink/22 px-2.5 py-1">
            <MaskIcon src={iconWifi} size={13} color={online ? "#f2f0ec" : "#8f8b86"} />
            <span className={`text-xs leading-[1.4] font-medium ${online ? "text-ink" : "text-dim"}`}>
              {healthError ? "Host offline" : (health?.host_label ?? "Connecting…")}
            </span>
          </div>
        </header>

        {/* Quick ask */}
        <button type="button" onClick={onAsk} className={`flex w-full items-center gap-2.5 rounded-[26px] px-4 py-3.5 text-left ${glass}`}>
          <img src={iconSearch} alt="" width={18} height={18} />
          <span className="flex-1 text-[15px] leading-[1.4] text-dim">Ask your archive…</span>
          <img src={iconMic} alt="" width={18} height={18} className="opacity-60" title="Voice input coming soon" />
        </button>

        {/* Primary CTA (Figma "Scan or upload document") with three sources. In the Android app,
            capture opens the camera directly; the other two open the system picker. */}
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
        <input ref={galleryRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={pick} />
        <input ref={pdfRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={pick} />
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={upload.kind === "analyzing"}
          aria-expanded={choosing}
          onClick={() => setChoosing((v) => !v)}
          className="flex w-full items-center justify-center gap-2 rounded-[26px] bg-ink px-4 py-[15px] disabled:opacity-70"
        >
          <img src={iconCamera} alt="" width={20} height={20} />
          <span className="text-[15px] leading-[1.4] font-semibold text-cta-text">Scan or upload document</span>
        </motion.button>
        <AnimatePresence initial={false}>
          {choosing && upload.kind !== "analyzing" && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`-mt-2 flex flex-col rounded-[22px] px-4 py-0.5 [&>*+*]:border-t [&>*+*]:border-ink/6 ${glass}`}
            >
              <SourceButton title="Take photo" sub="Use the camera" onClick={() => cameraRef.current?.click()} />
              <SourceButton title="Choose photo" sub="JPEG or PNG from your gallery" onClick={() => galleryRef.current?.click()} />
              <SourceButton title="Upload PDF" sub="From your files" onClick={() => pdfRef.current?.click()} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {upload.kind !== "idle" && (
            <motion.section
              key={upload.kind}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className={`flex flex-col gap-3 rounded-[24px] p-3.5 ${glass}`}
            >
              {upload.kind === "analyzing" && <AnalyzingCard name={upload.name} />}
              {upload.kind === "filed" && (
                <ResultCard
                  badge="ok"
                  filename={upload.filed.filename}
                  folder={upload.filed.folder}
                  when={timeAgo(new Date(upload.at).toISOString())}
                  note={`Saved automatically · ${percent(upload.analysis.confidence)}`}
                  reason={upload.analysis.reason}
                  onEdit={() => setEditing(true)}
                />
              )}
              {upload.kind === "review" && (
                <ResultCard
                  badge="review"
                  filename={upload.analysis.suggested_filename}
                  folder={upload.analysis.suggested_folder}
                  when="just now"
                  note={upload.analysis.quality.message ?? `Low confidence · ${percent(upload.analysis.confidence)}`}
                  reason={upload.analysis.reason}
                  onEdit={() => setEditing(true)}
                  editLabel="Review"
                />
              )}
              {upload.kind === "error" && (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] leading-[1.4] text-muted">{upload.message}</p>
                  <button type="button" onClick={() => setChoosing(true)} className="rounded-[10px] border border-ink/35 px-3 py-2 text-[13px] font-semibold text-ink">
                    Retry
                  </button>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {USE_MOCK && <h2 className="text-base leading-[1.4] font-semibold text-ink">Upcoming deadlines</h2>}
      </div>

      {USE_MOCK && (
        <div
          className="no-scrollbar flex gap-3 overflow-x-auto px-5"
          style={{ maskImage: `url("${deadlinesMask}")`, WebkitMaskImage: `url("${deadlinesMask}")`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskMode: "luminance" }}
        >
          {SAMPLE_DEADLINES.map((d) => (
            <div key={d.title} className={`flex w-[210px] shrink-0 flex-col gap-1.5 rounded-[24px] p-3.5 ${glass}`}>
              <img src={iconClock} alt="" width={18} height={18} />
              <p className="text-sm leading-[1.4] font-semibold text-ink">{d.title}</p>
              <p className="text-xs leading-[1.4] font-medium text-amber">{d.when}</p>
            </div>
          ))}
          <div className="w-5 shrink-0" />
        </div>
      )}

      <section className="flex flex-col gap-3 px-5">
        <h2 className="text-base font-semibold text-ink">Recently added</h2>
        <div className="flex flex-col rounded-[20px] border border-ink/9 bg-glass/68 px-3.5 py-1">
          {recent.length === 0 && <p className="py-3 text-[13px] text-dim">Nothing filed yet. Scan or upload your first document.</p>}
          {recent.map((d, i) => (
            <a
              key={d.document_id}
              href={api.fileUrl(d.document_id)}
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between gap-2 py-[11px] ${i > 0 ? "border-t border-ink/6" : ""}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[13.5px] font-medium text-ink">{d.filename}</span>
                <span className="text-[11.5px] text-dim">
                  {d.folder} · {timeAgo(d.filed_at ?? d.date)}
                </span>
              </span>
              <span className="text-lg text-dim">›</span>
            </a>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {editing && (upload.kind === "filed" || upload.kind === "review") && (
          <EditSheet
            key="edit"
            filename={upload.kind === "filed" ? upload.filed.filename : upload.analysis.suggested_filename}
            folder={upload.kind === "filed" ? upload.filed.folder : upload.analysis.suggested_folder}
            analysis={upload.analysis}
            canSave={upload.kind === "review"}
            onSave={fileReviewed}
            onClose={() => setEditing(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AnalyzingCard({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-[60px] w-12 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-ink/14">
        <img src={iconFile} alt="" width={19} height={19} />
        <motion.div
          className="absolute inset-x-0 h-6 bg-gradient-to-b from-transparent via-ink/25 to-transparent"
          animate={{ y: [-30, 60] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-semibold text-ink">Reading your document…</p>
        <p className="truncate text-xs text-dim">{name} · local AI</p>
      </div>
    </div>
  );
}

interface ResultProps {
  badge: "ok" | "review";
  filename: string;
  folder: string;
  when: string;
  note: string;
  reason: string | null;
  onEdit: () => void;
  editLabel?: string;
}

function ResultCard({ badge, filename, folder, when, note, reason, onEdit, editLabel = "Edit" }: ResultProps) {
  return (
    <>
      <div className="flex items-center justify-between">
        {badge === "ok" ? (
          <span className="flex items-center gap-1.5 rounded-[14px] border border-ok/30 bg-ok/14 px-2.5 py-1">
            <img src={dotGreen} alt="" width={8} height={8} />
            <span className="text-xs leading-[1.4] font-semibold text-ok">Auto-filed</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-[14px] border border-amber/40 bg-amber/14 px-2.5 py-1">
            <span className="size-2 rounded-full bg-amber" />
            <span className="text-xs leading-[1.4] font-semibold text-amber">Needs review</span>
          </span>
        )}
        <span className="text-xs leading-[1.4] text-dim">{when}</span>
      </div>
      <div className="flex items-start gap-3">
        <div className="flex h-[60px] w-12 shrink-0 items-center justify-center rounded-[10px] bg-ink/14">
          <img src={iconFile} alt="" width={19} height={19} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm leading-[1.4] font-semibold break-all text-ink">{filename}</p>
          <p className="flex items-center gap-1.5 text-xs leading-[1.4] font-medium text-ink">
            <img src={iconFolder} alt="" width={13} height={13} />
            {folder}
          </p>
          {reason && <p className="text-[11.5px] leading-[1.4] text-dim">Why: {reason}</p>}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] text-muted">{note}</span>
        <button type="button" onClick={onEdit} className="rounded-[10px] border border-ink/35 px-3 py-2 text-[13px] leading-[1.4] font-semibold text-ink">
          {editLabel}
        </button>
      </div>
    </>
  );
}

interface EditProps {
  filename: string;
  folder: FolderName;
  analysis: DocumentAnalysis;
  canSave: boolean;
  onSave: (filename: string, folder: FolderName) => void;
  onClose: () => void;
}

function EditSheet({ filename, folder, analysis, canSave, onSave, onClose }: EditProps) {
  const [name, setName] = useState(filename);
  const [dest, setDest] = useState<FolderName>(folder);
  const facts = [
    ["Type", analysis.doc_type],
    ["Date", analysis.date],
    ["Sender", analysis.sender],
    ["Amount", analysis.amount !== null ? `${analysis.amount.toFixed(2)} ${analysis.currency ?? ""}` : null],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <motion.div className="fixed inset-0 z-40 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <motion.div
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        exit={{ y: 40 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[430px] rounded-t-[28px] border border-ink/9 bg-[#151517] p-5 pb-8"
      >
        <h3 className="text-base font-semibold text-ink">{canSave ? "Review and file" : "Edit document"}</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {facts.map(([k, v]) => (
            <span key={k} className="rounded-full border border-ink/12 px-2.5 py-1 text-[11.5px] text-muted">
              {k}: <span className="text-ink">{v}</span>
            </span>
          ))}
        </div>
        <label className="mt-4 block text-xs text-dim">Filename</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={!canSave}
          className="mt-1 w-full rounded-[14px] border border-ink/12 bg-glass/80 px-3 py-2.5 text-sm text-ink outline-none focus:border-ink/40 disabled:text-muted"
        />
        <label className="mt-3 block text-xs text-dim">Folder</label>
        <div className="mt-1 flex flex-wrap gap-2">
          {FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              disabled={!canSave}
              onClick={() => setDest(f)}
              className={`rounded-full border px-3 py-1.5 text-[12.5px] ${f === dest ? "border-ink bg-ink text-cta-text" : "border-ink/15 text-muted"} disabled:opacity-60`}
            >
              {f}
            </button>
          ))}
        </div>
        {!canSave && <p className="mt-3 text-[11.5px] text-dim">Renaming filed documents is coming soon.</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-[18px] border border-ink/25 py-3 text-sm font-semibold text-ink">
            {canSave ? "Cancel" : "Close"}
          </button>
          {canSave && (
            <button type="button" onClick={() => onSave(name.trim(), dest)} className="flex-1 rounded-[18px] bg-ink py-3 text-sm font-semibold text-cta-text">
              File it
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function SourceButton({ title, sub, onClick }: { title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full flex-col gap-0.5 py-[11px] text-left leading-[1.3]">
      <span className="text-sm font-medium text-ink">{title}</span>
      <span className="text-xs text-muted">{sub}</span>
    </button>
  );
}
