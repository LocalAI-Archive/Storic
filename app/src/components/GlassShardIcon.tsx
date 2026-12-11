import type { FolderName } from '../api/types';
import shardInvoices from '../assets/figma/shard-invoices.svg';
import headerShardInvoices from '../assets/figma/header-shard-invoices.svg';
import shardContracts from '../assets/figma/shard-contracts.svg';
import shardInsurance from '../assets/figma/shard-insurance.svg';
import shardBank from '../assets/figma/shard-bank.svg';
import shardTaxes from '../assets/figma/shard-taxes.svg';
import shardMedical from '../assets/figma/shard-medical.svg';
import shardOther from '../assets/figma/shard-other.svg';
import docShardMediaMarkt from '../assets/figma/doc-shard-mediamarkt.svg';
import docShardVodafone from '../assets/figma/doc-shard-vodafone.svg';
import docShardApple from '../assets/figma/doc-shard-apple.svg';
import docShardIkea from '../assets/figma/doc-shard-ikea.svg';
import docShardVattenfall from '../assets/figma/doc-shard-vattenfall.svg';
import docShardAmazon from '../assets/figma/doc-shard-amazon.svg';

export type ShardVariant = FolderName | 'document';

interface ShardAssetSpec {
  src: string;
  // Percentages account for baked-in drop-shadow padding in Figma's exported SVGs.
  insetClass: string;
}

const FOLDER_SHARDS: Record<FolderName, ShardAssetSpec> = {
  Invoices: {
    src: shardInvoices,
    insetClass: 'inset-[-51.6%_-45.6%_-51.56%_-47.91%]',
  },
  Contracts: {
    src: shardContracts,
    insetClass: 'inset-[-49.62%_-47.77%_-47.5%_-43.51%]',
  },
  Insurance: {
    src: shardInsurance,
    insetClass: 'inset-[-54.29%_-43.53%_-49.42%_-43.49%]',
  },
  Bank: {
    src: shardBank,
    insetClass: 'inset-[-47.53%_-49.53%_-49.67%_-45.55%]',
  },
  Taxes: {
    src: shardTaxes,
    insetClass: 'inset-[-49.56%_-50.14%_-45.41%_-43.37%]',
  },
  Medical: {
    src: shardMedical,
    insetClass: 'inset-0',
  },
  Other: {
    src: shardOther,
    insetClass: 'inset-[-51.93%_-41.52%_-51.53%_-41.58%]',
  },
};

const DOC_SHARDS_DEFAULT = [
  docShardVodafone,
  docShardIkea,
  docShardVattenfall,
  docShardAmazon,
];

const DOC_SHARDS_SELECTED = [docShardMediaMarkt, docShardApple];

interface GlassShardIconProps {
  variant: ShardVariant;
  size?: number;
  selected?: boolean;
  docIndex?: number;
  className?: string;
}

export function GlassShardIcon({
  variant,
  size = 18,
  selected = false,
  docIndex = 0,
  className = '',
}: GlassShardIconProps) {
  let spec: ShardAssetSpec;

  if (variant === 'document') {
    const src = selected
      ? DOC_SHARDS_SELECTED[docIndex % DOC_SHARDS_SELECTED.length]
      : DOC_SHARDS_DEFAULT[docIndex % DOC_SHARDS_DEFAULT.length];
    spec = { src, insetClass: 'inset-0' };
  } else if (variant === 'Invoices' && size >= 36) {
    spec = {
      src: headerShardInvoices,
      insetClass: 'inset-[-19.16%_-13.16%_-19.13%_-15.36%]',
    };
  } else {
    spec = FOLDER_SHARDS[variant];
  }

  return (
    <div
      aria-hidden="true"
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <div className={`absolute ${spec.insetClass}`}>
        <img
          src={spec.src}
          alt=""
          draggable={false}
          className="block h-full w-full max-w-none"
        />
      </div>
    </div>
  );
}
