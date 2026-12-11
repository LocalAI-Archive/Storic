import { useEffect, useRef, useState } from 'react';
import { motion, type TargetAndTransition } from 'framer-motion';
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

type LayerPose = {
  rotate: number;
  scale: number;
  opacity: number;
} & TargetAndTransition;

const GALAXY_LAYERS: { src: string; rest: LayerPose; zoomed: LayerPose }[] = [
  {
    src: galaxyUltra,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 4, scale: 1.22, opacity: 1 },
  },
  {
    src: galaxyDeep,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 9, scale: 1.45, opacity: 0.97 },
  },
  {
    src: galaxyMid,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 20, scale: 2.2, opacity: 0.71 },
  },
  {
    src: galaxyNear,
    rest: { rotate: 0, scale: 1, opacity: 1 },
    zoomed: { rotate: 40, scale: 4.0, opacity: 0 },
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

// Offline inline SVG turbulence texture matching Figma's fine dust band inside the light beam.
const FINE_DUST_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 18 -13.5 0 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function GalaxyBackground({
  zoomed,
  enabled,
  transitionDelay = 0.16,
}: GalaxyBackgroundProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveEnabled = enabled && !reducedMotion;
  const isZoomed = zoomed && enabled;

  // Promote large vector layers to GPU textures only while zooming so settled SVGs stay crisp.
  const [moving, setMoving] = useState(false);
  const prevZoomed = useRef(isZoomed);

  useEffect(() => {
    if (prevZoomed.current === isZoomed) return;
    prevZoomed.current = isZoomed;
    if (!effectiveEnabled) {
      setMoving(false);
      return;
    }
    setMoving(true);
    const timer = window.setTimeout(() => setMoving(false), 960);
    return () => window.clearTimeout(timer);
  }, [isZoomed, effectiveEnabled]);

  const transition = {
    duration: effectiveEnabled ? GALAXY_DURATION : 0.01,
    delay: effectiveEnabled ? transitionDelay : 0,
    ease: GALAXY_EASE,
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        backgroundImage:
          'linear-gradient(140.1944deg, rgb(18, 18, 19) 7.1429%, rgb(38, 38, 40) 42.857%, rgb(14, 14, 15) 78.571%)',
      }}
    >
      {/* Fine sparkle dust inside diagonal beam (Figma: Sparkles in light) */}
      <motion.div
        className="absolute inset-0 mix-blend-screen"
        initial={false}
        animate={isZoomed ? { rotate: 6, scale: 1.35 } : { rotate: 0, scale: 1 }}
        transition={transition}
        style={{
          backgroundImage: FINE_DUST_DATA_URI,
          backgroundRepeat: 'repeat',
          opacity: 0.22,
          WebkitMaskImage:
            'linear-gradient(144.62deg, rgba(0,0,0,0) 24%, #000 45%, #000 54%, rgba(0,0,0,0) 72%)',
          maskImage:
            'linear-gradient(144.62deg, rgba(0,0,0,0) 24%, #000 45%, #000 54%, rgba(0,0,0,0) 72%)',
        }}
      />

      {/* Diagonal light beam (Figma: Light beam) */}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={isZoomed ? { rotate: 6, scale: 1.35 } : { rotate: 0, scale: 1 }}
        transition={transition}
        style={{
          backgroundImage:
            'linear-gradient(144.6166deg, rgba(255, 255, 255, 0) 26.241%, rgba(255, 255, 255, 0.13) 43.972%, rgba(255, 255, 255, 0.07) 50.355%, rgba(255, 255, 255, 0) 65.957%)',
        }}
      />

      {/* 4 Figma Desktop SVG depth layers (1920x1280 centered over 1440x900) */}
      {GALAXY_LAYERS.map((layer) => (
        <motion.img
          key={layer.src}
          src={layer.src}
          alt=""
          draggable={false}
          className={`absolute max-w-none ${moving ? 'will-change-transform' : ''}`}
          style={{
            left: '-12.5%',
            top: '-21.111%',
            width: '133.333%',
            height: '142.222%',
          }}
          initial={false}
          animate={isZoomed ? layer.zoomed : layer.rest}
          transition={transition}
        />
      ))}

      {/* Resting star-sized shards in the galaxy band; FlyingShard takes over on folder entry. */}
      {RESTING_SHARDS.map((shard) => (
        <motion.img
          key={`${shard.src}-${shard.x}-${shard.y}`}
          src={shard.src}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{
            left: `${(shard.x / DESKTOP_FRAME_W) * 100}%`,
            top: `${(shard.y / DESKTOP_FRAME_H) * 100}%`,
            width: 38,
            height: 38,
            x: '-50%',
            y: '-50%',
          }}
          initial={false}
          animate={{
            scale: 0.074,
            rotate: shard.rotate,
            opacity: isZoomed ? 0 : 0.9,
          }}
          transition={
            isZoomed
              ? { duration: 0, delay: effectiveEnabled ? transitionDelay : 0 }
              : {
                  duration: effectiveEnabled ? 0.24 : 0.01,
                  delay: effectiveEnabled ? 0.65 : 0,
                }
          }
        />
      ))}
    </div>
  );
}
