// Faceted glass shard icons exported from Figma (folder and document variants).
import invoices from "../assets/figma/folder-invoices.svg";
import contracts from "../assets/figma/folder-contracts.svg";
import insurance from "../assets/figma/folder-insurance.svg";
import bank from "../assets/figma/folder-bank.svg";
import taxes from "../assets/figma/folder-taxes.svg";
import medical from "../assets/figma/folder-medical.svg";
import other from "../assets/figma/folder-other.svg";
import headerInvoices from "../assets/figma/header-invoices.svg";
import doc1 from "../assets/figma/doc-shard-1.svg";
import doc2 from "../assets/figma/doc-shard-2.svg";
import doc3 from "../assets/figma/doc-shard-3.svg";
import doc4 from "../assets/figma/doc-shard-4.svg";
import doc5 from "../assets/figma/doc-shard-5.svg";
import doc6 from "../assets/figma/doc-shard-6.svg";
import type { FolderName } from "../api/types";

// Insets (top, right, bottom, left in %) keep the glow outside the icon box, as in Figma.
type Inset = [number, number, number, number];
const FOLDER_SHARDS: Record<FolderName, { src: string; inset: Inset }> = {
  Invoices: { src: invoices, inset: [-20.42, -14.42, -20.39, -16.63] },
  Contracts: { src: contracts, inset: [-18.43, -16.53, -16.35, -12.35] },
  Insurance: { src: insurance, inset: [-22.9, -12.37, -18.29, -12.34] },
  Bank: { src: bank, inset: [-16.37, -18.36, -18.46, -14.38] },
  Taxes: { src: taxes, inset: [-18.39, -18.79, -14.28, -12.26] },
  Medical: { src: medical, inset: [0, 0, 0, 0] },
  Other: { src: other, inset: [-20.64, -10.36, -20.37, -10.4] },
};
const HEADER_INVOICES = { src: headerInvoices, inset: [-25.08, -19.08, -25.04, -21.33] as Inset };

export function FolderShard({ folder, size, header = false }: { folder: FolderName; size: number; header?: boolean }) {
  const s = header && folder === "Invoices" ? HEADER_INVOICES : FOLDER_SHARDS[folder];
  const [t, r, b, l] = s.inset;
  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }}>
      <img src={s.src} alt="" draggable={false} className="absolute block max-w-none" style={{ top: `${t}%`, left: `${l}%`, width: `calc(100% - ${l + r}%)`, height: `calc(100% - ${t + b}%)` }} />
    </span>
  );
}

// Amber shards mark highlighted documents (warranty / selected); the rest cycle through neutral glass.
const DOC_NEUTRAL = [doc2, doc4, doc5, doc6];
const DOC_AMBER = [doc1, doc3];

export function DocShard({ index, amber = false, size = 34 }: { index: number; amber?: boolean; size?: number }) {
  const list = amber ? DOC_AMBER : DOC_NEUTRAL;
  return <img src={list[index % list.length]} alt="" width={size} height={size} draggable={false} className="block shrink-0" />;
}
