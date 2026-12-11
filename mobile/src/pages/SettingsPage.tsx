import { useEffect, useState, type ReactNode } from "react";
import { api, API_BASE, USE_MOCK } from "../api/client";
import type { HealthStatus } from "../api/types";
import dotGreen from "../assets/figma/dot-green.svg";
import switchOn from "../assets/figma/switch-on.svg";
import switchOff from "../assets/figma/switch-off.svg";

interface Props {
  health: HealthStatus | null;
  healthError: boolean;
  galaxy: boolean;
  onGalaxy: (on: boolean) => void;
}

// Live values come from GET /api/health and /api/folders. Everything else is a read-only placeholder.
export function SettingsPage({ health, healthError, galaxy, onGalaxy }: Props) {
  const [docs, setDocs] = useState<number | null>(null);
  useEffect(() => {
    api.folders().then(
      (r) => setDocs(r.result.total_documents),
      () => setDocs(null),
    );
  }, []);

  const online = !healthError && health?.status === "online";
  const host = health?.host_label.split("·")[0].trim() || "your PC";
  const model = health?.active_model?.replace(/-GGUF$/, "") ?? "–";
  const server = API_BASE.replace(/^https?:\/\//, "").replace(/\/api$/, "");

  return (
    <div className="flex flex-col gap-4 px-5">
      <header className="flex flex-col gap-1 pt-2 pb-1">
        <h1 className="text-[34px] leading-[1.15] font-bold tracking-[-0.68px] text-ink">Settings</h1>
        <p className="text-[13px] leading-[1.35] text-muted">{health ? `${health.host_label} · ${model}` : healthError ? "Host offline" : "Connecting…"}</p>
      </header>

      <section className="flex flex-col gap-2.5 rounded-[20px] border border-ink/9 bg-glass/72 p-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            {online ? <img src={dotGreen} alt="" width={8} height={8} /> : <span className="size-2 rounded-full bg-dim" />}
            <span className="text-sm leading-[1.3] font-semibold text-ink">{online ? `Connected to ${host}` : "Not connected"}</span>
          </span>
          {online && health?.telemetry === false && (
            <span className="rounded-full border border-ok/25 bg-ok/15 px-2 py-[3px] text-[10px] leading-[1.2] font-semibold text-ok">Offline-safe</span>
          )}
        </div>
        <p className="text-xs leading-[1.35] text-muted">
          {USE_MOCK ? "Demo data" : server}
          {health?.telemetry === false ? " · 0 bytes sent to cloud" : ""}
        </p>
        {health && (
          <div className="flex flex-wrap gap-1.5">
            {[health.device, health.tokens_per_s ? `${Math.round(health.tokens_per_s)} tok/s` : null, health.lemonade_reachable ? "Lemonade ready" : "Lemonade offline"]
              .filter(Boolean)
              .map((p) => (
                <span key={p} className="rounded-[8px] bg-ink/6 px-2 py-1 text-[11px] leading-[1.2] font-semibold text-muted">
                  {p}
                </span>
              ))}
          </div>
        )}
      </section>

      <Group label="LOCAL AI">
        <Row title="Active model" value={model} />
        <Row title="Runtime" value={health?.device ?? "–"} />
        <Row title="Server" value={server} />
      </Group>

      <Group label="CAMERA & SCANNING">
        <Row title="Photo quality traffic light" sub="Check blur, corners & glare · coming soon" toggle={false} />
        <Row title="Keep original photo" sub="Unchanged bytes + SHA-256" toggle />
        <Row title="Wi-Fi only uploads" sub="Allow over Tailscale data" toggle={false} />
      </Group>

      <Group label="FILING & REVIEW">
        <Row title="Confirm before filing" sub="Off: confident uploads file automatically" toggle={false} />
        <Row title="Deadline radar" sub="Coming soon" toggle={false} />
        <Row title="Filename format" value="YYYY_MM_DD_…" />
        <Row title="Folder style" value="7 flat folders" />
      </Group>

      <Group label="ARCHIVE & APP">
        <Row title="Archive storage" value={docs === null ? "–" : `${docs} docs`} />
        <Row title="Language" value="English" />
        <Row title="3D galaxy transition" toggle={galaxy} onToggle={() => onGalaxy(!galaxy)} />
        <Row title="Cloud calls" value={health?.telemetry === false ? "0 cloud calls" : "–"} good={health?.telemetry === false} />
      </Group>

      <p className="pt-1 pb-2 text-center text-[11px] leading-[1.3] text-dim">Storic v0.1 · Everything stays on your device</p>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-[11px] leading-[1.3] font-semibold tracking-[0.66px] text-dim">{label}</h2>
      <div className="flex flex-col rounded-[18px] border border-ink/9 bg-glass/68 px-4 py-0.5 [&>*+*]:border-t [&>*+*]:border-ink/6">{children}</div>
    </section>
  );
}

interface RowProps {
  title: string;
  sub?: string;
  value?: string;
  good?: boolean;
  toggle?: boolean;
  onToggle?: () => void;
}

function Row({ title, sub, value, good, toggle, onToggle }: RowProps) {
  const content = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-[1.3]">
        <span className="text-sm font-medium text-ink">{title}</span>
        {sub && <span className="text-xs text-muted">{sub}</span>}
      </span>
      {toggle !== undefined ? (
        <img src={toggle ? switchOn : switchOff} alt={toggle ? "On" : "Off"} width={38} height={22} className={onToggle ? "" : "opacity-70"} />
      ) : (
        <span className="flex items-center gap-2 text-[13px] leading-[1.3]">
          <span className={good ? "text-ok" : "text-muted"}>{value}</span>
        </span>
      )}
    </>
  );
  return onToggle ? (
    <button type="button" role="switch" aria-checked={toggle} onClick={onToggle} className="flex w-full items-center justify-between gap-3 py-[11px] text-left">
      {content}
    </button>
  ) : (
    <div className="flex items-center justify-between gap-3 py-[11px]">{content}</div>
  );
}
