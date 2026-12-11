import { motion, type TargetAndTransition } from 'framer-motion';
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

interface GalaxyBackgroundProps {
  zoomed: boolean;
  enabled: boolean;
  transitionDelay?: number;
}

const EASE = [0.22, 1, 0.36, 1] as const;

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

type FloatingShardPose = {
  left: string;
  top: string;
  scale: number;
  rotate: number;
  opacity: number;
} & TargetAndTransition;

const FLOATING_SHARDS: { src: string; rest: FloatingShardPose; zoomed: FloatingShardPose }[] = [
  {
    src: docShardMediaMarkt,
    rest: { left: '65.14%', top: '24.22%', scale: 0.08, rotate: -46, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '25.67%', scale: 1, rotate: 0, opacity: 0 },
  },
  {
    src: docShardVodafone,
    rest: { left: '42.92%', top: '53.12%', scale: 0.08, rotate: 62, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '35.22%', scale: 1, rotate: 0, opacity: 0 },
  },
  {
    src: docShardApple,
    rest: { left: '77.66%', top: '37.59%', scale: 0.08, rotate: -74, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '44.78%', scale: 1, rotate: 0, opacity: 0 },
  },
  {
    src: docShardIkea,
    rest: { left: '37.36%', top: '67.56%', scale: 0.08, rotate: 40, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '54.33%', scale: 1, rotate: 0, opacity: 0 },
  },
  {
    src: docShardVattenfall,
    rest: { left: '59.59%', top: '62.01%', scale: 0.08, rotate: -58, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '63.89%', scale: 1, rotate: 0, opacity: 0 },
  },
  {
    src: docShardAmazon,
    rest: { left: '51.26%', top: '34.25%', scale: 0.08, rotate: 70, opacity: 0.9 },
    zoomed: { left: '26.11%', top: '73.44%', scale: 1, rotate: 0, opacity: 0 },
  },
];

// Offline inline SVG turbulence texture matching Figma's fine dust band inside the light beam.
const FINE_DUST_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 18 -13.5 0 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function GalaxyBackground({
  zoomed,
  enabled,
  transitionDelay = 0.16,
}: GalaxyBackgroundProps) {
  const isZoomed = zoomed && enabled;
  const transition = {
    duration: enabled ? 0.66 : 0.01,
    delay: enabled ? transitionDelay : 0,
    ease: EASE,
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
          className="absolute max-w-none"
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

      {/* 6 floating crystal doc shards embedded along the galaxy band */}
      {FLOATING_SHARDS.map((shard) => (
        <motion.img
          key={shard.src}
          src={shard.src}
          alt=""
          draggable={false}
          className="absolute h-[38px] w-[38px] max-w-none"
          style={{ x: '-50%', y: '-50%' }}
          initial={false}
          animate={isZoomed ? shard.zoomed : shard.rest}
          transition={transition}
        />
      ))}
    </div>
  );
}
