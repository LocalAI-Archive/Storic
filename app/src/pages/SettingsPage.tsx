import { AUTO_FILE_CONFIDENCE_THRESHOLD, type HealthStatus } from '../api/types';
import { API_BASE_URL, USE_MOCK } from '../api/client';
import { SmartphoneIcon } from '../components/Icons';

interface SettingsPageProps {
  health: HealthStatus | null;
  healthOffline: boolean;
  lastHealthCheckAt: string | null;
  isCheckingHealth: boolean;
  totalDocuments: number;
  galaxyZoomEnabled: boolean;
  onToggleGalaxyZoom: () => void;
  onRefreshHealth: () => Promise<void>;
}

function ReadOnlySwitch({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full p-0.5 transition-colors ${
        checked ? 'bg-[#D6BE96]' : 'bg-[#F2F0EC]/20'
      }`}
    >
      <span
        className={`h-[18px] w-[18px] rounded-full bg-[#121212] transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </span>
  );
}

export function SettingsPage({
  health,
  healthOffline,
  lastHealthCheckAt,
  isCheckingHealth,
  totalDocuments,
  galaxyZoomEnabled,
  onToggleGalaxyZoom,
  onRefreshHealth,
}: SettingsPageProps) {
  const isConnecting = health === null && !healthOffline;
  const isOnline = Boolean(health?.lemonade_reachable) && !healthOffline;
  const activeModel = health?.active_model || 'Qwen3-VL-4B-Instruct-GGUF';
  const deviceLabel = health?.device || 'GPU';
  const confidencePct = Math.round(AUTO_FILE_CONFIDENCE_THRESHOLD * 100);

  return (
    <div className="mx-auto flex w-full max-w-[1148px] flex-col gap-5 px-8 xl:px-12 pt-9 pb-20">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[36px] xl:text-[38px] font-bold leading-[1.15] tracking-[-0.76px] text-[#F2F0EC]">
            Settings
          </h1>
          <p className="text-[14px] text-[#BDB9B3]">
            Configure your local AI, archive folder, filing rules, and private device access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-full border border-[#F2F0EC]/[0.09] bg-[#131315]/88 px-3.5 py-2 text-[12px] font-medium text-[#F2F0EC]">
            <span
              className={`h-2 w-2 rounded-full ${
                isConnecting ? 'bg-[#D6BE96]' : isOnline ? 'bg-[#9CCFAE]' : 'bg-[#E57373]'
              }`}
            />
            <span>
              {USE_MOCK
                ? 'Mock API · local'
                : isConnecting
                  ? 'Checking backend…'
                  : isOnline
                    ? `Backend · ${API_BASE_URL.replace(/^https?:\/\//, '')}`
                    : 'Backend unreachable'}
            </span>
          </div>
          <button
            type="button"
            disabled={isCheckingHealth}
            onClick={() => {
              void onRefreshHealth();
            }}
            className="rounded-[10px] border border-[#F2F0EC]/30 px-4 py-[9px] text-[13px] font-semibold text-[#F2F0EC] transition-colors hover:bg-[#F2F0EC]/10 disabled:opacity-50 cursor-pointer"
          >
            {isCheckingHealth ? 'Checking…' : 'Test connection'}
          </button>
        </div>
      </header>

      {/* 2-column grid */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_410px]">
        {/* Left column */}
        <div className="flex flex-col gap-5">
          {/* Local AI & Models */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#F2F0EC]">Local AI &amp; Models</h2>
              <span className="rounded-full border border-[#D6BE96]/30 bg-[#D6BE96]/15 px-2.5 py-1 text-[11px] font-semibold text-[#D6BE96]">
                100% Offline
              </span>
            </div>

            <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
              ACTIVE CHAT MODEL
            </p>

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#F2F0EC]/30 bg-[#F2F0EC]/[0.11] px-3.5 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#D6BE96]">
                  <span className="h-2 w-2 rounded-full bg-[#D6BE96]" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#F2F0EC]">{activeModel}</p>
                  <p className="truncate text-[12px] text-[#BDB9B3]">
                    {deviceLabel}
                    {health?.tokens_per_s != null ? ` · ~${health.tokens_per_s.toFixed(1)} tok/s` : ''} ·{' '}
                    {isConnecting ? 'Checking runtime' : isOnline ? 'Demo active' : 'Offline'}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  isOnline
                    ? 'border-[#9CCFAE]/30 bg-[#9CCFAE]/15 text-[#9CCFAE]'
                    : isConnecting
                      ? 'border-[#D6BE96]/30 bg-[#D6BE96]/15 text-[#D6BE96]'
                      : 'border-[#E57373]/30 bg-[#E57373]/15 text-[#F6B8B8]'
                }`}
              >
                {isOnline ? 'Active' : isConnecting ? 'Checking' : 'Offline'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#F2F0EC]/[0.08] bg-[#F2F0EC]/[0.04] px-3.5 py-3 opacity-80">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-4 w-4 shrink-0 rounded-full border-[1.5px] border-[#8F8B86]/70" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#F2F0EC]">
                    Qwen3.5-9B-GGUF
                  </p>
                  <p className="truncate text-[12px] text-[#BDB9B3]">
                    Higher accuracy · Model switcher coming post-demo
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#F2F0EC]/[0.07] px-2.5 py-1 text-[11px] font-semibold text-[#BDB9B3]">
                Post-demo
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
                  RUNTIME BACKEND
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] p-1 text-[12px]">
                  <span className="rounded-[7px] bg-[#F2F0EC] py-1.5 text-center font-semibold text-[#121212]">
                    {deviceLabel}
                  </span>
                  <span className="py-1.5 text-center font-medium text-[#8F8B86]">Vulkan</span>
                  <span className="py-1.5 text-center font-medium text-[#8F8B86]">CPU</span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
                  IMAGE / SCANS
                </p>
                <div className="flex items-center justify-between rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] px-3 py-2 text-[12px]">
                  <span className="font-medium text-[#F2F0EC]">OpenCV + VL</span>
                  <span className="text-[11px] text-[#8F8B86]">Post-demo</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
                BACKEND API ENDPOINT (LOOPBACK ONLY)
              </p>
              <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] px-3.5 py-2 text-[13px] text-[#F2F0EC]">
                <span className="truncate font-mono text-[12.5px]">{API_BASE_URL}</span>
                <span className="shrink-0 rounded-full bg-[#9CCFAE]/15 px-2 py-0.5 text-[11px] font-semibold text-[#9CCFAE]">
                  Telemetry {health?.telemetry ? 'on' : 'off'}
                </span>
              </div>
            </div>
          </section>

          {/* Filing & Review Rules */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3.5">
            <h2 className="text-[16px] font-semibold text-[#F2F0EC]">
              Filing &amp; Review Rules
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-[#F2F0EC]">
                  Auto-file confident uploads
                </p>
                <p className="text-[12px] text-[#BDB9B3]">
                  Immediately files uploads when confidence is at least {confidencePct} % (Edit anytime)
                </p>
              </div>
              <ReadOnlySwitch checked />
            </div>

            <div className="flex items-center justify-between gap-4 opacity-75">
              <div>
                <p className="text-[13px] font-medium text-[#F2F0EC]">
                  Photo quality traffic light
                </p>
                <p className="text-[12px] text-[#BDB9B3]">
                  Warn if a scan or receipt photo is blurry or cut off (Post-demo)
                </p>
              </div>
              <ReadOnlySwitch checked={false} />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-[#F2F0EC]">
                  Keep original bytes (SHA-256)
                </p>
                <p className="text-[12px] text-[#BDB9B3]">
                  Store digital originals unchanged for auditability
                </p>
              </div>
              <ReadOnlySwitch checked />
            </div>

            <div className="h-px w-full bg-[#F2F0EC]/[0.07]" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
                  FILENAME TEMPLATE
                </p>
                <div className="rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] px-3 py-2 text-[12px] font-medium text-[#F2F0EC]">
                  YYYY_MM_DD_Company_ShortSlug.pdf
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
                  FOLDER STRUCTURE
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] p-1 text-[12px]">
                  <span className="rounded-[7px] bg-[#F2F0EC] py-1.5 text-center font-semibold text-[#121212]">
                    7 flat folders
                  </span>
                  <span className="py-1.5 text-center font-medium text-[#8F8B86]">Locked</span>
                </div>
              </div>
            </div>
          </section>

          {/* Archive & Storage */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3.5">
            <h2 className="text-[16px] font-semibold text-[#F2F0EC]">Archive &amp; Storage</h2>
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#F2F0EC]">{totalDocuments} filed documents</span>
              <span className="font-medium text-[#9CCFAE]">SQLite FTS5 index</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled
                title="Coming soon"
                className="rounded-[10px] border border-[#F2F0EC]/20 px-3.5 py-2 text-[12px] font-semibold text-[#8F8B86] opacity-60 cursor-not-allowed"
              >
                Rebuild search index (Coming soon)
              </button>
              <button
                type="button"
                disabled
                title="Coming soon"
                className="rounded-[10px] bg-[#F2F0EC]/[0.06] px-3.5 py-2 text-[12px] font-medium text-[#8F8B86] opacity-60 cursor-not-allowed"
              >
                Export audit log (Coming soon)
              </button>
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          {/* Privacy & Offline Proof */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnecting ? 'bg-[#D6BE96]' : isOnline ? 'bg-[#9CCFAE]' : 'bg-[#E57373]'
                }`}
              />
              <h2 className="text-[16px] font-semibold text-[#F2F0EC]">
                Zero cloud connections
              </h2>
            </div>
            <p className="text-[12px] leading-[1.4] text-[#BDB9B3]">
              All PDF extraction, indexing, and inference stay on loopback on this machine.
            </p>

            <div className="flex flex-col divide-y divide-[#F2F0EC]/[0.07] text-[12px]">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#BDB9B3]">External API calls</span>
                <span className="font-semibold text-[#9CCFAE]">0 (loopback enforced)</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#BDB9B3]">Telemetry</span>
                <span className="font-medium text-[#F2F0EC]">
                  {health?.telemetry ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#BDB9B3]">Active hardware</span>
                <span className="font-medium text-[#F2F0EC]">
                  {health ? `${health.device} · ${health.host_label}` : isConnecting ? 'Checking…' : 'Unknown'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[#BDB9B3]">Last health check</span>
                <span className="font-medium text-[#D6BE96]">
                  {lastHealthCheckAt || 'Pending…'}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isCheckingHealth}
              onClick={() => {
                void onRefreshHealth();
              }}
              className="mt-1 h-[40px] w-full rounded-[10px] bg-[#F2F0EC] px-4 text-[13px] font-semibold text-[#121212] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isCheckingHealth ? 'Running health check…' : 'Run offline check'}
            </button>
          </section>

          {/* Phone & Remote Access (Post-demo) */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#F2F0EC]">
                Phone &amp; Remote Access
              </h2>
              <span className="rounded-full bg-[#F2F0EC]/[0.08] px-2.5 py-1 text-[11px] font-semibold text-[#BDB9B3]">
                Post-demo
              </span>
            </div>
            <p className="text-[12px] leading-[1.4] text-[#BDB9B3]">
              Connect the mobile client over an authorized Tailscale Serve HTTPS tunnel away from home.
            </p>
            <div className="flex items-center justify-between rounded-[14px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] px-3.5 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <SmartphoneIcon className="h-[18px] w-[18px] shrink-0 text-[#BDB9B3]" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#F2F0EC]">
                    Tailscale HTTPS proxy
                  </p>
                  <p className="truncate text-[11px] text-[#BDB9B3]">
                    Loopback desktop API protected during demo
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-[#8F8B86]">Standby</span>
            </div>
          </section>

          {/* Appearance & Language */}
          <section className="rounded-[28px] border border-[#F2F0EC]/[0.09] bg-[#131315]/86 p-6 flex flex-col gap-3">
            <h2 className="text-[16px] font-semibold text-[#F2F0EC]">
              Appearance &amp; Language
            </h2>
            <p className="text-[11px] font-semibold tracking-[0.66px] text-[#8F8B86]">
              UI LANGUAGE
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#F2F0EC]/[0.09] bg-[#F2F0EC]/[0.05] p-1 text-[12px]">
              <span className="rounded-[7px] bg-[#F2F0EC] py-1.5 text-center font-semibold text-[#121212]">
                English
              </span>
              <span className="py-1.5 text-center font-medium text-[#8F8B86]">Deutsch (soon)</span>
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#BDB9B3]">Background</span>
              <span className="font-medium text-[#F2F0EC]">Charcoal Sparkle</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-[#F2F0EC]">
                3D galaxy zoom transition
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={galaxyZoomEnabled}
                onClick={onToggleGalaxyZoom}
                className={`inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  galaxyZoomEnabled ? 'bg-[#D6BE96]' : 'bg-[#F2F0EC]/20'
                }`}
              >
                <span
                  className={`h-[18px] w-[18px] rounded-full bg-[#121212] transition-transform ${
                    galaxyZoomEnabled ? 'translate-x-[18px]' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <div className="h-px w-full bg-[#F2F0EC]/[0.07]" />
            <p className="text-[11px] text-[#8F8B86]">Storic v0.1 · Local Hackathon Build</p>
          </section>
        </div>
      </div>
    </div>
  );
}
