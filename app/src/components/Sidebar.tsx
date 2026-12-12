import { memo } from 'react';
import { FLAT_FOLDERS, type FolderCount, type FolderName, type HealthStatus } from '../api/types';
import { USE_MOCK } from '../api/client';
import { GlassShardIcon } from './GlassShardIcon';
import { HomeIcon, SearchIcon, SlidersIcon } from './Icons';

export type ActiveView =
  | { type: 'home' }
  | { type: 'search' }
  | { type: 'settings' }
  | { type: 'folder'; folder: FolderName };

interface SidebarProps {
  activeView: ActiveView;
  folders: FolderCount[];
  health: HealthStatus | null;
  healthOffline: boolean;
  onNavigate: (view: ActiveView) => void;
}

export const Sidebar = memo(function Sidebar({
  activeView,
  folders,
  health,
  healthOffline,
  onNavigate,
}: SidebarProps) {
  const countMap = new Map<FolderName, number>(folders.map((f) => [f.name, f.count]));

  const isConnecting = health === null && !healthOffline;
  const isReachable = Boolean(health?.lemonade_reachable) && !healthOffline;
  const hasModel = Boolean(health?.active_model);

  const statusDotClass = healthOffline
    ? 'bg-[#E57373]'
    : isConnecting
      ? 'bg-[#D6BE96]'
      : isReachable && hasModel
        ? 'bg-[#9CCFAE]'
        : 'bg-[#D6BE96]';

  const statusHeadline = healthOffline
    ? 'Local AI · unreachable'
    : isConnecting
      ? 'Local AI · connecting…'
      : isReachable && hasModel
        ? 'Local AI · running offline'
        : 'Local AI · model missing';

  const modelDetail = health
    ? [
        health.active_model || 'No model loaded',
        health.device,
        typeof health.tokens_per_s === 'number' ? `${health.tokens_per_s.toFixed(1)} tok/s` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : healthOffline
      ? 'Backend API not reachable'
      : 'Connecting to local runtime…';

  return (
    <aside className="relative z-10 flex h-full w-[264px] xl:w-[280px] shrink-0 flex-col gap-6 rounded-[22px] border border-[#F2F0EC]/[0.09] bg-[#111111]/72 p-3 backdrop-blur-sm">
      {/* Brand header */}
      <button
        type="button"
        onClick={() => onNavigate({ type: 'home' })}
        aria-label="Storic Home"
        className="flex items-center gap-2.5 px-3 pt-3 text-left transition-opacity hover:opacity-90 cursor-pointer"
      >
        <img
          src="/logo.png"
          alt="Storic"
          draggable={false}
          className="h-7 w-auto max-w-[160px] object-contain select-none"
        />
      </button>

      {/* Primary navigation */}
      <nav aria-label="Primary" className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onNavigate({ type: 'home' })}
          className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-[9px] text-left text-[14px] leading-[1.4] text-[#F2F0EC] transition-colors cursor-pointer ${
            activeView.type === 'home'
              ? 'bg-[#F2F0EC]/[0.14] font-semibold'
              : 'font-medium hover:bg-[#F2F0EC]/[0.07]'
          }`}
        >
          <HomeIcon className="h-4 w-4 shrink-0" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ type: 'search' })}
          className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-[9px] text-left text-[14px] leading-[1.4] text-[#F2F0EC] transition-colors cursor-pointer ${
            activeView.type === 'search'
              ? 'bg-[#F2F0EC]/[0.14] font-semibold'
              : 'font-medium hover:bg-[#F2F0EC]/[0.07]'
          }`}
        >
          <SearchIcon className="h-4 w-4 shrink-0" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ type: 'settings' })}
          className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-[9px] text-left text-[14px] leading-[1.4] text-[#F2F0EC] transition-colors cursor-pointer ${
            activeView.type === 'settings'
              ? 'bg-[#F2F0EC]/[0.14] font-semibold'
              : 'font-medium hover:bg-[#F2F0EC]/[0.07]'
          }`}
        >
          <SlidersIcon className="h-4 w-4 shrink-0" />
          <span>Settings</span>
        </button>
      </nav>

      {/* 7 Flat folders */}
      <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.88px] text-[#8F8B86]">
          FOLDERS
        </p>
        {FLAT_FOLDERS.map((folderName) => {
          const isSelected = activeView.type === 'folder' && activeView.folder === folderName;
          const count = countMap.get(folderName) ?? 0;
          return (
            <button
              key={folderName}
              type="button"
              onClick={() => onNavigate({ type: 'folder', folder: folderName })}
              className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#F2F0EC]/[0.14] font-semibold text-[#F2F0EC]'
                  : 'font-normal text-[#F2F0EC] hover:bg-[#F2F0EC]/[0.07]'
              }`}
            >
              <GlassShardIcon variant={folderName} size={18} selected={isSelected} />
              <span className="min-w-0 flex-1 truncate text-[14px] leading-[1.4]">{folderName}</span>
              <span className="shrink-0 text-[12px] font-medium leading-[1.4] text-[#8F8B86]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Local AI status badge (dynamically driven by GET /api/health) */}
      <div className="shrink-0 rounded-[10px] bg-[#F2F0EC]/[0.14] p-[14px] flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} />
            <span className="truncate text-[13px] font-semibold leading-[1.4] text-[#F2F0EC]">
              {statusHeadline}
            </span>
          </div>
          {USE_MOCK && (
            <span className="shrink-0 rounded-full border border-[#D6BE96]/40 bg-[#D6BE96]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#D6BE96]">
              Mock
            </span>
          )}
        </div>
        <p className="truncate text-[12px] leading-[1.4] text-[#BDB9B3]" title={modelDetail}>
          {modelDetail}
        </p>
        <p className="truncate text-[12px] leading-[1.4] text-[#BDB9B3]">
          {health?.host_label ? `${health.host_label} · Nothing leaves device` : 'Nothing leaves this computer'}
        </p>
      </div>
    </aside>
  );
});
