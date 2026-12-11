import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "./api/client";
import type { FolderName, HealthStatus } from "./api/types";
import { GalaxyBackground, type GalaxyDepth } from "./components/GalaxyBackground";
import { TabBar, type Tab } from "./components/TabBar";
import { HomePage } from "./pages/HomePage";
import { SearchPage } from "./pages/SearchPage";
import { FolderDetailPage, FoldersPage } from "./pages/FoldersPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [folder, setFolder] = useState<FolderName | null>(null);
  const [focusSearch, setFocusSearch] = useState(false);
  const [galaxyOn, setGalaxyOn] = useState(true);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const { result } = await api.health();
        if (alive) {
          setHealth(result);
          setHealthError(false);
        }
      } catch {
        if (alive) setHealthError(true);
      }
    };
    // Poll only while the app is visible: no network or battery use in the background.
    let id: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      clearInterval(id);
      if (document.visibilityState === "visible") {
        void poll();
        id = setInterval(poll, 15_000);
      }
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  function go(next: Tab) {
    setFocusSearch(false);
    setFolder(null);
    setTab(next);
  }

  const depth: GalaxyDepth = !galaxyOn ? 0 : tab !== "folders" ? 0 : folder ? 2 : 1;
  const zooming = depth > 0;
  const view = tab === "folders" && folder ? `folder:${folder}` : tab;
  // Figma "Fade mask": content fades out over ~34 px right above the tab bar (Search: above the
  // floating input) and under the status bar. Alpha gradients in px, so it fits every screen height.
  const bottomEdge = `calc(max(16px, env(safe-area-inset-bottom)) + ${tab === "search" ? 145 : 64}px)`;
  const topEdge = "max(28px, env(safe-area-inset-top))";
  const mask = `linear-gradient(to bottom, transparent ${topEdge}, #000 calc(${topEdge} + 26px), #000 calc(100% - ${bottomEdge} - 40px), rgba(0,0,0,0.75) calc(100% - ${bottomEdge} - 26px), rgba(0,0,0,0.3) calc(100% - ${bottomEdge} - 12px), transparent calc(100% - ${bottomEdge}))`;

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div id="frame" className="relative h-full w-full max-w-[430px] overflow-hidden bg-canvas md:h-[844px] md:max-h-full md:w-[390px] md:rounded-[48px] md:border md:border-ink/10">
        <GalaxyBackground depth={depth} />

        <main
          className="no-scrollbar absolute inset-0 z-10 overflow-x-hidden overflow-y-auto pt-[max(58px,calc(env(safe-area-inset-top)+24px))]"
          // Room below the last card: past the bottom fade plus a 16 px gap, on every device.
          style={{ maskImage: mask, WebkitMaskImage: mask, paddingBottom: `calc(${bottomEdge} + 56px)` }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              // Zoom views choreograph their own entry (shards fly in, rows fade in late).
              initial={{ opacity: zooming ? 1 : 0 }}
              animate={{ opacity: 1, transition: { duration: 0.3, ease: "easeOut" } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            >
              {tab === "home" && (
                <HomePage
                  health={health}
                  healthError={healthError}
                  onAsk={() => {
                    go("search");
                    setFocusSearch(true);
                  }}
                />
              )}
              {tab === "search" && <SearchPage autoFocus={focusSearch} overlay={overlay} />}
              {tab === "folders" && !folder && <FoldersPage onOpen={setFolder} />}
              {tab === "folders" && folder && <FolderDetailPage folder={folder} onBack={() => setFolder(null)} />}
              {tab === "settings" && <SettingsPage health={health} healthError={healthError} galaxy={galaxyOn} onGalaxy={setGalaxyOn} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Floating controls that must not scroll with the page (e.g. the Search input). */}
        <div ref={setOverlay} className="pointer-events-none absolute inset-0 z-20 [&>*]:pointer-events-auto" />

        <TabBar active={tab} onChange={go} />
      </div>
    </div>
  );
}
