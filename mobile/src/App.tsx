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
import contentMask from "./assets/figma/content-mask.svg";
import searchMask from "./assets/figma/search-content-mask.svg";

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
    void poll();
    const id = setInterval(poll, 15_000);
    return () => {
      alive = false;
      clearInterval(id);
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
  const mask = tab === "search" ? searchMask : contentMask;

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div id="frame" className="relative h-full w-full max-w-[430px] overflow-hidden bg-canvas md:h-[844px] md:max-h-full md:w-[390px] md:rounded-[48px] md:border md:border-ink/10">
        <GalaxyBackground depth={depth} />

        <main
          className="no-scrollbar absolute inset-0 z-10 overflow-x-hidden overflow-y-auto pt-[max(58px,calc(env(safe-area-inset-top)+24px))] pb-[118px]"
          style={{ maskImage: `url("${mask}")`, WebkitMaskImage: `url("${mask}")`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskMode: "luminance" }}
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
