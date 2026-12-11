import tabHome from "../assets/figma/tab-home.svg";
import tabSearch from "../assets/figma/tab-search.svg";
import tabFolder from "../assets/figma/tab-folder.svg";
import tabSliders from "../assets/figma/tab-sliders.svg";
import { MaskIcon } from "./MaskIcon";

export type Tab = "home" | "search" | "folders" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: tabHome },
  { id: "search", label: "Search", icon: tabSearch },
  { id: "folders", label: "Folders", icon: tabFolder },
  { id: "settings", label: "Settings", icon: tabSliders },
];

export function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav
      className="absolute inset-x-4 z-30 flex h-16 items-start justify-between rounded-[32px] border border-ink/9 bg-glass/95 px-5 py-[11px]"
      style={{ bottom: "max(16px, env(safe-area-inset-bottom))" }}
    >
      {TABS.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-current={on ? "page" : undefined}
            className="flex min-w-12 flex-col items-center gap-1"
          >
            <MaskIcon src={t.icon} size={22} color={on ? "#f2f0ec" : "#8f8b86"} />
            <span className={`text-[11px] leading-[1.4] ${on ? "font-semibold text-ink" : "font-medium text-dim"}`}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
