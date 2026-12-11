import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api/client";
import type { DocumentSummary, FolderName, FolderOverview } from "../api/types";
import { FOLDERS } from "../api/types";
import { DocShard, FolderShard } from "../components/GlassShard";
import { FlyingShard } from "../components/FlyingShard";
import { SHARDS } from "../components/GalaxyBackground";
import { docTitle, money, sumAmounts } from "../lib/docs";

// Phase 3 of the zoom: titles and rows fade in after the camera move (650–850 ms).
const fadeIn = (i: number) => ({
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25, delay: 0.55 + i * 0.03, ease: "easeOut" as const },
});

// Hidden document shards in the galaxy band (Figma 77:2, "Doc shards layer").
const DOC_STARTS = [
  { x: 268, y: 178, r: -48 },
  { x: 154, y: 286, r: 58 },
  { x: 308, y: 362, r: -74 },
  { x: 122, y: 468, r: 42 },
  { x: 226, y: 566, r: -64 },
  { x: 96, y: 612, r: 72 },
];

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
      <motion.header className="flex flex-col gap-1" {...fadeIn(0)}>
        <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-1.02px] text-ink">Folders</h1>
        <p className="text-[13px] leading-[1.4] text-muted">
          {failed ? "Can't reach your archive right now." : data ? `${data.total_documents} documents · ${FOLDERS.length} fragments` : "Loading…"}
        </p>
      </motion.header>
      <div className="flex flex-col gap-3">
        {FOLDERS.map((f, i) => {
          const n = counts.get(f);
          const start = SHARDS.find((x) => x.folder === f)!;
          return (
            <button
              key={f}
              type="button"
              onClick={() => onOpen(f)}
              className="relative flex h-[66px] w-full items-center gap-2.5 rounded-[16px] pr-4 pl-[66px] text-left active:opacity-80"
            >
              <motion.span aria-hidden className="absolute inset-0 rounded-[16px] border border-white/8 bg-glass/62" {...fadeIn(i + 1)} />
              <FlyingShard className="absolute top-[13px] left-[13px]" from={{ x: start.x, y: start.y, rotate: start.r, scale: 0.06 }}>
                <FolderShard folder={f} size={40} />
              </FlyingShard>
              <motion.span className="relative flex min-w-0 flex-1 flex-col gap-0.5 leading-[1.35]" {...fadeIn(i + 1)}>
                <span className="text-base font-semibold text-ink">{f}</span>
                <span className="text-xs text-muted">{n === undefined ? "–" : `${n} ${n === 1 ? "document" : "documents"}`}</span>
              </motion.span>
              <motion.span className="relative text-lg leading-none text-ink/38" {...fadeIn(i + 1)}>›</motion.span>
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
      <motion.button type="button" onClick={onBack} className="flex w-fit items-center gap-1.5 pt-1 pb-0.5 font-medium text-muted" {...fadeIn(0)}>
        <span className="text-base leading-[1.1]">‹</span>
        <span className="text-[13px] leading-[1.25]">Folders</span>
      </motion.button>
      <header className="flex items-center gap-3 pb-0.5">
        {/* The tapped folder shard settles from its row (Folders screen) into the header. */}
        <FlyingShard from={{ x: 54, y: 166 + 78 * FOLDERS.indexOf(folder), rotate: 0, scale: 40 / 34 }}>
          <FolderShard folder={folder} size={34} header />
        </FlyingShard>
        <motion.div className="flex flex-col gap-0.5" {...fadeIn(0)}>
          <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.64px] text-ink">{folder}</h1>
          <p className="text-[12.5px] leading-[1.3] text-muted">
            {docs ? `${docs.length} ${docs.length === 1 ? "document" : "documents"}${total ? ` · ${total}` : ""}` : "Loading…"}
          </p>
        </motion.div>
      </header>

      {years.length > 0 && (
        <motion.div className="no-scrollbar flex gap-1.5 overflow-x-auto" {...fadeIn(1)}>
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
        </motion.div>
      )}

      {docs && shown.length === 0 && <p className="py-6 text-center text-[13px] text-dim">No documents here yet.</p>}

      {shown.map((d, i) => (
        <a
          key={d.document_id}
          href={api.fileUrl(d.document_id)}
          target="_blank"
          rel="noreferrer"
          className="relative flex h-[72px] w-full items-center justify-between gap-2 rounded-[18px] pr-3.5 pl-[62px]"
        >
          <motion.span aria-hidden className="absolute inset-0 rounded-[18px] border border-ink/8 bg-glass/66" {...fadeIn(i + 2)} />
          <FlyingShard
            className="absolute top-[19px] left-[14px]"
            from={{ ...DOC_STARTS[i % DOC_STARTS.length], rotate: DOC_STARTS[i % DOC_STARTS.length].r, scale: 0.07 }}
          >
            <DocShard index={i} amber={i === 0} />
          </FlyingShard>
          <motion.span className="relative flex min-w-0 flex-1 flex-col gap-0.5" {...fadeIn(i + 2)}>
            <span className="truncate text-sm leading-[1.25] font-semibold text-ink">{docTitle(d)}</span>
            <span className="truncate text-[11.5px] leading-[1.3] text-muted">{[d.sender, d.date?.replaceAll("-", "_")].filter(Boolean).join(" · ")}</span>
          </motion.span>
          <motion.span className="relative flex shrink-0 items-center gap-2" {...fadeIn(i + 2)}>
            {d.amount !== null && <span className="text-[13px] leading-[1.2] font-semibold text-ink">{money(d.amount, d.currency)}</span>}
            <span className="text-[17px] leading-none text-ink/38">›</span>
          </motion.span>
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
