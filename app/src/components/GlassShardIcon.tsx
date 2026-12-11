import { useId } from 'react';
import type { FolderName } from '../api/types';

export type ShardVariant = FolderName | 'document';

interface ShardGeometry {
  base: string;
  highlight: string;
  facet: string;
}

const SHARD_GEOMETRIES: Record<ShardVariant, ShardGeometry> = {
  Invoices: {
    base: '18,2 34,9 37,26 24,38 7,33 3,15',
    highlight: '18,2 34,9 21,17 9,12',
    facet: '21,17 34,9 37,26 24,38',
  },
  Contracts: {
    base: '14,3 33,5 36,24 27,37 6,34 4,17',
    highlight: '14,3 33,5 22,16 4,17',
    facet: '22,16 33,5 36,24 27,37',
  },
  Insurance: {
    base: '20,2 35,12 33,31 19,38 5,28 7,10',
    highlight: '20,2 35,12 20,18 7,10',
    facet: '20,18 35,12 33,31 19,38',
  },
  Bank: {
    base: '11,3 31,4 37,20 29,36 10,35 3,19',
    highlight: '11,3 31,4 21,17 3,19',
    facet: '21,17 37,20 29,36 10,35',
  },
  Taxes: {
    base: '21,2 36,14 31,34 15,37 4,25 8,8',
    highlight: '21,2 36,14 19,17 8,8',
    facet: '19,17 36,14 31,34 15,37',
  },
  Medical: {
    base: '17,2 33,8 36,27 21,38 6,31 4,13',
    highlight: '17,2 33,8 19,18 4,13',
    facet: '19,18 33,8 36,27 21,38',
  },
  Other: {
    base: '16,3 32,7 36,25 23,37 8,33 4,16',
    highlight: '16,3 32,7 20,17 4,16',
    facet: '20,17 32,7 36,25 23,37',
  },
  document: {
    base: '19,2 35,11 33,30 18,38 5,29 6,11',
    highlight: '19,2 35,11 20,17 6,11',
    facet: '20,17 35,11 33,30 18,38',
  },
};

interface GlassShardIconProps {
  variant: ShardVariant;
  size?: number;
  selected?: boolean;
  className?: string;
}

export function GlassShardIcon({
  variant,
  size = 18,
  selected = false,
  className = '',
}: GlassShardIconProps) {
  const uid = useId().replace(/:/g, '');
  const geom = SHARD_GEOMETRIES[variant] ?? SHARD_GEOMETRIES.Other;

  const baseId = `shard-base-${uid}`;
  const highlightId = `shard-hi-${uid}`;
  const facetId = `shard-fac-${uid}`;
  const strokeColor = selected ? 'rgba(214, 190, 150, 0.72)' : 'rgba(255, 255, 255, 0.48)';
  const shadow = selected
    ? 'drop-shadow(0 0 10px rgba(214, 190, 150, 0.28))'
    : 'drop-shadow(0 0 10px rgba(255, 255, 255, 0.22))';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ filter: shadow, flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={baseId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={selected ? '#F3DFC1' : '#FFFFFF'} stopOpacity={selected ? 0.3 : 0.28} />
          <stop offset="100%" stopColor={selected ? '#B89B6E' : '#DCE0E8'} stopOpacity={0.07} />
        </linearGradient>
        <linearGradient id={highlightId} x1="8" y1="2" x2="26" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={selected ? '#D6BE96' : '#FFFFFF'} stopOpacity={selected ? 0.34 : 0.62} />
          <stop offset="100%" stopColor={selected ? '#D6BE96' : '#FFFFFF'} stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id={facetId} x1="18" y1="12" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.14} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
      </defs>

      <polygon points={geom.base} fill={`url(#${baseId})`} stroke={strokeColor} strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points={geom.highlight} fill={`url(#${highlightId})`} />
      <polygon points={geom.facet} fill={`url(#${facetId})`} />
    </svg>
  );
}
