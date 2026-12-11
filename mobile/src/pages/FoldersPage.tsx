import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api/client";
import type { DocumentSummary, FolderName, FolderOverview } from "../api/types";
import { FOLDERS } from "../api/types";
import { DocShard, FolderShard } from "../components/GlassShard";
import { docTitle, money, sumAmounts } from "../lib/docs";

const EASE = [0.22, 1, 0.36, 1] as const;
// Shards fly in from the galaxy band (tiny, rotated) and settle as row icons.
const shardIn = (i: number) => ({
  initial: { scale: 0.06, rotate: i % 2 ? 70 : -60, opacity: 0 },
  animate: { scale: 1, rotate: 0, opacity: 1 },
  transition: { duration: 0.63, delay: 0.12 + i * 0.03, ease: EASE },
});

export function FoldersPage({ onOpen }: { onOpen: (f: FolderName) => void }) {
  const [data, setData] = useState<FolderOverview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.folders().then(
      (r) => setData(r.result),
      () => setFailed(true),
    );
  }, []);

  const counts = new Map(data?.folders.map((f) => [f.name, f.count]));

  return (
    <div className="flex flex-col gap-4 px-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-1.02px] text-ink">Folders</h1>
        <p className="text-[13px] leading-[1.4] text-muted">
          {failed ? "Can't reach your archive right now." : data ? `${data.total_documents} documents · ${FOLDERS.length} fragments` : "Loading…"}
        </p>
      </header>
      <div className="flex flex-col gap-3">
        {FOLDERS.map((f, i) => {
          const n = counts.get(f);
          return (
            <button
              key={f}
              type="button"
              onClick={() => onOpen(f)}
              className="relative flex h-[66px] w-full items-center gap-2.5 rounded-[16px] border border-white/8 bg-glass/62 pr-4 pl-[66px] text-left active:bg-glass/80"
            >
              <motion.span className="absolute top-[13px] left-[13px]" {...shardIn(i)}>
                <FolderShard folder={f} size={40} />
              </motion.span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-[1.35]">
                <span className="text-base font-semibold text-ink">{f}</span>
                <span className="text-xs text-muted">{n === undefined ? "–" : `${n} ${n === 1 ? "document" : "documents"}`}</span>
              </span>
              <span className="text-lg leading-none text-ink/38">›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FolderDetailPage({ folder, onBack }: { folder: FolderName; onBack: () => void }) {
  const [docs, setDocs] = useState<DocumentSummary[] | null>(null);
  const [year, setYear] = useState<string>("All");

  useEffect(() => {
    api.documents(folder).then(
      (r) => setDocs([...r.result.documents].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))),
      () => setDocs([]),
    );
  }, [folder]);

  const years = useMemo(() => [...new Set((docs ?? []).map((d) => d.date?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(), [docs]);
  const shown = (docs ?? []).filter((d) => year === "All" || d.date?.startsWith(year));
  const total = docs ? sumAmounts(docs) : "";

  return (
    <div className="flex flex-col gap-3.5 px-5">
      <button type="button" onClick={onBack} className="flex w-fit items-center gap-1.5 pt-1 pb-0.5 font-medium text-muted">
        <span className="text-base leading-[1.1]">‹</span>
        <span className="text-[13px] leading-[1.25]">Folders</span>
      </button>
      <header className="flex items-center gap-3 pb-0.5">
        <motion.span initial={{ scale: 1.2, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.63, ease: EASE }}>
          <FolderShard folder={folder} size={34} header />
        </motion.span>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.64px] text-ink">{folder}</h1>
          <p className="text-[12.5px] leading-[1.3] text-muted">
            {docs ? `${docs.length} ${docs.length === 1 ? "document" : "documents"}${total ? ` · ${total}` : ""}` : "Loading…"}
          </p>
        </div>
      </header>

      {years.length > 0 && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {["All", ...years].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYear(y)}
              className={`shrink-0 rounded-full px-[11px] py-[5px] text-[11px] leading-[1.2] ${
                y === year ? "bg-ink font-semibold text-cta-text" : "border border-ink/9 bg-glass/65 font-medium text-muted"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      )}

      {docs && shown.length === 0 && <p className="py-6 text-center text-[13px] text-dim">No documents here yet.</p>}

      {shown.map((d, i) => (
        <a
          key={d.document_id}
          href={api.fileUrl(d.document_id)}
          target="_blank"
          rel="noreferrer"
          className="relative flex h-[72px] w-full items-center justify-between gap-2 rounded-[18px] border border-ink/8 bg-glass/66 pr-3.5 pl-[62px]"
        >
          <motion.span className="absolute top-[19px] left-[14px]" {...shardIn(i)}>
            <DocShard index={i} amber={i === 0} />
          </motion.span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm leading-[1.25] font-semibold text-ink">{docTitle(d)}</span>
            <span className="truncate text-[11.5px] leading-[1.3] text-muted">{[d.sender, d.date?.replaceAll("-", "_")].filter(Boolean).join(" · ")}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {d.amount !== null && <span className="text-[13px] leading-[1.2] font-semibold text-ink">{money(d.amount, d.currency)}</span>}
            <span className="text-[17px] leading-none text-ink/38">›</span>
          </span>
        </a>
      ))}

      {docs && docs.length > 0 && (
        <p className="pt-0.5 pb-2 text-center text-[11px] leading-[1.3] text-dim">
          Showing {shown.length} of {docs.length} · Sorted newest first
        </p>
      )}
    </div>
  );
}
