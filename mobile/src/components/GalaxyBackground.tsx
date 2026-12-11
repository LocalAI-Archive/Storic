// Diagonal galaxy band from Figma (Mobile frames, 390x844) with 4 depth layers.
// `depth` drives the 3D zoom: 0 = resting (Home/Search/Settings),
// 1 = Folders (Stage 1), 2 = Folder detail (Stage 2). Keyframes from app/README.md.
import { useEffect, useRef, useState } from "react";
import galaxyUltra from "../assets/figma/galaxy-ultra.svg";
import galaxyDeep from "../assets/figma/galaxy-deep.svg";
import galaxyMid from "../assets/figma/galaxy-mid.svg";
import galaxyNear from "../assets/figma/galaxy-near.svg";
import shardInvoices from "../assets/figma/shard-invoices.svg";
import shardContracts from "../assets/figma/shard-contracts.svg";
import shardInsurance from "../assets/figma/shard-insurance.svg";
import shardBank from "../assets/figma/shard-bank.svg";
import shardTaxes from "../assets/figma/shard-taxes.svg";
import shardMedical from "../assets/figma/shard-medical.svg";
import shardOther from "../assets/figma/shard-other.svg";

export type GalaxyDepth = 0 | 1 | 2;

export const FRAME_W = 390;
export const FRAME_H = 844;
export const EASE = [0.22, 1, 0.36, 1] as const;

type Pose = { rotate: number; scale: number; opacity: number };
const LAYERS: { src: string; poses: [Pose, Pose, Pose] }[] = [
  { src: galaxyUltra, poses: [{ rotate: 0, scale: 1, opacity: 1 }, { rotate: 6, scale: 1.2, opacity: 1 }, { rotate: 18, scale: 1.65, opacity: 1 }] },
  { src: galaxyDeep, poses: [{ rotate: 0, scale: 1, opacity: 1 }, { rotate: 10, scale: 1.35, opacity: 1 }, { rotate: 32, scale: 2.3, opacity: 0.85 }] },
  { src: galaxyMid, poses: [{ rotate: 0, scale: 1, opacity: 1 }, { rotate: 34, scale: 2.25, opacity: 0.78 }, { rotate: 74, scale: 4.7, opacity: 0 }] },
  { src: galaxyNear, poses: [{ rotate: 0, scale: 1, opacity: 1 }, { rotate: 72, scale: 4.6, opacity: 0 }, { rotate: 92, scale: 6, opacity: 0 }] },
];
const BEAM: [Pose, Pose, Pose] = [
  { rotate: 0, scale: 1, opacity: 1 },
  { rotate: 12, scale: 1.33, opacity: 1 },
  { rotate: 26, scale: 1.75, opacity: 1 },
];

// Layer SVGs carry their own resting opacity; pose opacity is a multiplier of it.
// Resting folder shards hidden in the band (centre x/y in the 390x844 frame, rotation).
export const SHARDS = [
  { folder: "Invoices", src: shardInvoices, x: 295, y: 225, r: -52, w: 22.1157, h: 22.3362 },
  { folder: "Contracts", src: shardContracts, x: 118, y: 530, r: 64, w: 22.0546, h: 22.1902 },
  { folder: "Insurance", src: shardInsurance, x: 245, y: 395, r: -78, w: 22, h: 22 },
  { folder: "Bank", src: shardBank, x: 182, y: 315, r: 45, w: 22, h: 22 },
  { folder: "Taxes", src: shardTaxes, x: 165, y: 620, r: -60, w: 22, h: 22 },
  { folder: "Medical", src: shardMedical, x: 212, y: 478, r: 54, w: 2.4, h: 2.4 },
  { folder: "Other", src: shardOther, x: 92, y: 430, r: 70, w: 21.8534, h: 22.3528 },
];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

const CSS_EASE = `cubic-bezier(${EASE.join(",")})`;
const poseStyle = (p: Pose) => ({ transform: `rotate(${p.rotate}deg) scale(${p.scale})`, opacity: p.opacity });

export function GalaxyBackground({ depth = 0 }: { depth?: GalaxyDepth }) {
  // Layers stay on their own GPU layer, so the zoom is a pure compositor animation (CSS
  // transitions, no JS per frame). GPU layers keep the raster from when they were promoted,
  // so once the camera settles we drop the hint for a moment to re-raster crisp at the new scale.
  const [crisp, setCrisp] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let t2: ReturnType<typeof setTimeout>;
    const t1 = setTimeout(() => {
      setCrisp(true);
      t2 = setTimeout(() => setCrisp(false), 120);
    }, 800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [depth]);

  // Figma Smart Animate: 750 ms, cubic-bezier(0.22, 1, 0.36, 1). Positive CSS angles turn clockwise.
  const transition = `transform 750ms ${CSS_EASE}, opacity 750ms ${CSS_EASE}`;
  const layer = crisp ? "" : "will-change-transform";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ backgroundImage: "linear-gradient(109.11deg, #121213 7.14%, #262628 42.86%, #0e0e0f 78.57%)" }}
      />
      <div
        className={`absolute inset-0 ${layer}`}
        style={{
          backgroundImage:
            "linear-gradient(112.13deg, rgba(255,255,255,0) 26.24%, rgba(255,255,255,0.13) 43.97%, rgba(255,255,255,0.07) 50.36%, rgba(255,255,255,0) 65.96%)",
          transition,
          ...poseStyle(BEAM[depth]),
        }}
      />
      {LAYERS.map((l) => (
        <img
          key={l.src}
          src={l.src}
          alt=""
          draggable={false}
          decoding="sync"
          className={`absolute max-w-none ${layer}`}
          style={{
            left: pct(-125, FRAME_W),
            top: pct(-98, FRAME_H),
            width: pct(640, FRAME_W),
            height: pct(1040, FRAME_H),
            transition,
            ...poseStyle(l.poses[depth]),
          }}
        />
      ))}
      {SHARDS.map((s) => (
        <img
          key={s.src}
          src={s.src}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{
            left: pct(s.x, FRAME_W),
            top: pct(s.y, FRAME_H),
            width: s.w,
            height: s.h,
            transform: `translate(-50%, -50%) rotate(${s.r}deg)`,
            opacity: depth === 0 ? 1 : 0,
            // The page shards take over from these positions, so hide instantly on zoom-in.
            transition: depth === 0 ? "opacity 200ms ease-out 550ms" : "none",
          }}
        />
      ))}
    </div>
  );
}
