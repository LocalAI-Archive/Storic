import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import type { FolderName } from '../api/types';
import galaxyUltra from '../assets/figma/galaxy-ultra.svg';
import galaxyDeep from '../assets/figma/galaxy-deep.svg';
import galaxyMid from '../assets/figma/galaxy-mid.svg';
import galaxyNear from '../assets/figma/galaxy-near.svg';
import docShardMediaMarkt from '../assets/figma/doc-shard-mediamarkt.svg';
import docShardVodafone from '../assets/figma/doc-shard-vodafone.svg';
import docShardApple from '../assets/figma/doc-shard-apple.svg';
import docShardIkea from '../assets/figma/doc-shard-ikea.svg';
import docShardVattenfall from '../assets/figma/doc-shard-vattenfall.svg';
import docShardAmazon from '../assets/figma/doc-shard-amazon.svg';
import shardInvoices from '../assets/figma/shard-invoices.svg';
import shardContracts from '../assets/figma/shard-contracts.svg';
import shardInsurance from '../assets/figma/shard-insurance.svg';
import shardBank from '../assets/figma/shard-bank.svg';
import shardTaxes from '../assets/figma/shard-taxes.svg';
import shardMedical from '../assets/figma/shard-medical.svg';
import shardOther from '../assets/figma/shard-other.svg';

interface GalaxyBackgroundProps {
  zoomed: boolean;
  enabled: boolean;
  transitionDelay?: number;
}

export const DESKTOP_FRAME_W = 1440;
export const DESKTOP_FRAME_H = 900;
export const GALAXY_EASE = [0.22, 1, 0.36, 1] as const;
export const GALAXY_DURATION = 0.75;

const CSS_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface LayerPose {
  rotate: number;
  scale: number;
  opacity: number;
}

interface GalaxyLayerSpec {
  src: string;
  width: number;
  height: number;
  rest: LayerPose;
  zoomed: LayerPose;
}

// Cap galaxy-near scale at 2.6x as it fades out to prevent giant HiDPI tile thrash.
const GALAXY_LAYERS: GalaxyLayerSpec[] = [
  {
    src: galaxyUltra,
    width: 1440,
    height: 960,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 4, scale: 1.22, opacity: 1 },
  },
  {
    src: galaxyDeep,
    width: 1600,
    height: 1066,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 9, scale: 1.45, opacity: 0.97 },
  },
  {
    src: galaxyMid,
    width: 1920,
    height: 1280,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 20, scale: 2.2, opacity: 0.71 },
  },
  {
    src: galaxyNear,
    width: 1280,
    height: 853,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 40, scale: 2.6, opacity: 0 },
  },
];

export interface GalaxyShardStart {
  src: string;
  x: number;
  y: number;
  rotate: number;
}

export const DOC_SHARD_STARTS: GalaxyShardStart[] = [
  { src: docShardMediaMarkt, x: 940, y: 220, rotate: -46 },
  { src: docShardVodafone, x: 620, y: 480, rotate: 62 },
  { src: docShardApple, x: 1120, y: 340, rotate: -74 },
  { src: docShardIkea, x: 540, y: 610, rotate: 40 },
  { src: docShardVattenfall, x: 860, y: 560, rotate: -58 },
  { src: docShardAmazon, x: 740, y: 310, rotate: 70 },
];

export const FOLDER_SHARD_STARTS: Record<FolderName, GalaxyShardStart> = {
  Invoices: { src: shardInvoices, x: 1020, y: 195, rotate: -52 },
  Contracts: { src: shardContracts, x: 680, y: 420, rotate: 64 },
  Insurance: { src: shardInsurance, x: 910, y: 315, rotate: -78 },
  Bank: { src: shardBank, x: 790, y: 265, rotate: 45 },
  Taxes: { src: shardTaxes, x: 720, y: 520, rotate: -60 },
  Medical: { src: shardMedical, x: 845, y: 395, rotate: 54 },
  Other: { src: shardOther, x: 615, y: 365, rotate: 70 },
};

const RESTING_SHARDS: GalaxyShardStart[] = [
  ...DOC_SHARD_STARTS,
  ...Object.values(FOLDER_SHARD_STARTS),
];

function paintBeamAndDust(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Figma Light beam (144.6166deg linear gradient)
  const rad = (144.6166 * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  const gradLen = Math.abs(w * sinA) + Math.abs(h * cosA);
  const half = gradLen / 2;
  const x0 = w / 2 - half * sinA;
  const y0 = h / 2 + half * cosA;
  const x1 = w / 2 + half * sinA;
  const y1 = h / 2 - half * cosA;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0.2624, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.4397, 'rgba(255, 255, 255, 0.13)');
  grad.addColorStop(0.5036, 'rgba(255, 255, 255, 0.07)');
  grad.addColorStop(0.6596, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Deterministic fine sparkle dust inside the diagonal beam (replaces runtime feTurbulence)
  let seed = 0x517cc1b7;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < 950; i += 1) {
    const px = rand() * w;
    const py = rand() * h;
    const proj = ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / (gradLen * gradLen);
    if (proj < 0.24 || proj > 0.72) continue;

    let band = 1;
    if (proj < 0.45) {
      band = (proj - 0.24) / (0.45 - 0.24);
    } else if (proj > 0.54) {
      band = (0.72 - proj) / (0.72 - 0.54);
    }
    const alpha = Math.max(0, Math.min(1, band)) * (0.06 + rand() * 0.26);
    const size = rand() > 0.84 ? 1.6 : 1.0;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.fillRect(px, py, size, size);
  }
}

function bakeSvgOnce(src: string, canvas: HTMLCanvasElement, cancelledRef: { cancelled: boolean }): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = new Image();
  img.onload = () => {
    if (cancelledRef.cancelled) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  img.src = src;
}

function bakeRestingShards(canvas: HTMLCanvasElement, cancelledRef: { cancelled: boolean }): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (const shard of RESTING_SHARDS) {
    const img = new Image();
    img.onload = () => {
      if (cancelledRef.cancelled) return;
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.rotate((shard.rotate * Math.PI) / 180);
      ctx.drawImage(img, -2, -2, 4, 4);
      ctx.restore();
    };
    img.src = shard.src;
  }
}

function useBakedCanvasLayers(
  layerRefs: RefObject<(HTMLCanvasElement | null)[]>,
  beamRef: RefObject<HTMLCanvasElement | null>,
  shardsRef: RefObject<HTMLCanvasElement | null>
): void {
  useEffect(() => {
    const state = { cancelled: false };
    // A GPU reset (sleep, display change, driver restart) clears accelerated 2D canvases and
    // fires `contextrestored` on an empty bitmap: paint each canvas again, or the galaxy stays dark.
    const painters: [HTMLCanvasElement, () => void][] = [];

    GALAXY_LAYERS.forEach((layer, idx) => {
      const canvas = layerRefs.current?.[idx];
      if (canvas) {
        painters.push([canvas, () => bakeSvgOnce(layer.src, canvas, state)]);
      }
    });
    const beam = beamRef.current;
    if (beam) {
      painters.push([beam, () => paintBeamAndDust(beam)]);
    }
    const shards = shardsRef.current;
    if (shards) {
      painters.push([shards, () => bakeRestingShards(shards, state)]);
    }

    for (const [canvas, paint] of painters) {
      paint();
      canvas.addEventListener('contextrestored', paint);
    }

    return () => {
      state.cancelled = true;
      for (const [canvas, paint] of painters) {
        canvas.removeEventListener('contextrestored', paint);
      }
    };
  }, [layerRefs, beamRef, shardsRef]);
}

export const GalaxyBackground = memo(function GalaxyBackground({
  zoomed,
  enabled,
  transitionDelay = 0.17,
}: GalaxyBackgroundProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const layerRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const beamRef = useRef<HTMLCanvasElement | null>(null);
  const shardsRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useBakedCanvasLayers(layerRefs, beamRef, shardsRef);

  const effectiveEnabled = enabled && !reducedMotion;
  const isZoomed = zoomed && effectiveEnabled;
  const durMs = effectiveEnabled ? Math.round(GALAXY_DURATION * 1000) : 1;
  const delayMs = effectiveEnabled ? Math.round(transitionDelay * 1000) : 0;
  const layerTransition = `transform ${durMs}ms ${CSS_EASE} ${delayMs}ms, opacity ${durMs}ms ${CSS_EASE} ${delayMs}ms`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        backgroundImage:
          'linear-gradient(140.1944deg, rgb(18, 18, 19) 7.1429%, rgb(38, 38, 40) 42.857%, rgb(14, 14, 15) 78.571%)',
      }}
    >
      {/* Merged diagonal light beam + deterministic fine sparkle dust */}
      <canvas
        ref={beamRef}
        width={DESKTOP_FRAME_W}
        height={DESKTOP_FRAME_H}
        className="absolute inset-0 h-full w-full will-change-transform"
        style={{
          transform: isZoomed
            ? 'translate3d(0, 0, 0) rotate(6deg) scale(1.35)'
            : 'translate3d(0, 0, 0) rotate(0deg) scale(1)',
          transition: `transform ${durMs}ms ${CSS_EASE} ${delayMs}ms`,
        }}
      />

      {/* 4 pre-baked cosmic depth layers moving solely on GPU compositor */}
      {GALAXY_LAYERS.map((layer, idx) => {
        const pose = isZoomed ? layer.zoomed : layer.rest;
        return (
          <canvas
            key={layer.src}
            ref={(el) => {
              layerRefs.current[idx] = el;
            }}
            width={layer.width}
            height={layer.height}
            className="absolute max-w-none will-change-transform"
            style={{
              left: '-12.5%',
              top: '-21.111%',
              width: '133.333%',
              height: '142.222%',
              opacity: pose.opacity,
              transform: `translate3d(0, 0, 0) rotate(${pose.rotate}deg) scale(${pose.scale})`,
              transition: layerTransition,
            }}
          />
        );
      })}

      {/* 13 resting galaxy star specks; FlyingShard takes over seamlessly on folder entry */}
      <canvas
        ref={shardsRef}
        width={DESKTOP_FRAME_W}
        height={DESKTOP_FRAME_H}
        className="absolute inset-0 h-full w-full will-change-transform"
        style={{
          opacity: isZoomed ? 0 : 0.9,
          transition: isZoomed
            ? `opacity 0ms linear ${delayMs}ms`
            : `opacity ${effectiveEnabled ? 240 : 1}ms ease-out ${effectiveEnabled ? 650 : 0}ms`,
        }}
      />
    </div>
  );
});
