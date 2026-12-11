import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "./api/client";
import type { HealthStatus } from "./api/types";
import { GalaxyBackground, type GalaxyDepth } from "./components/GalaxyBackground";
import { TabBar, type Tab } from "./components/TabBar";
import { HomePage } from "./pages/HomePage";
import { ComingNext } from "./pages/ComingNext";
import contentMask from "./assets/figma/content-mask.svg";

const DEPTH: Record<Tab, GalaxyDepth> = { home: 0, search: 0, settings: 0, folders: 1 };

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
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

  const galaxyZoom = DEPTH[tab] > 0;

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-canvas md:h-[844px] md:max-h-full md:w-[390px] md:rounded-[48px] md:border md:border-ink/10">
        <GalaxyBackground depth={DEPTH[tab]} />

        <main
          className="no-scrollbar absolute inset-0 z-10 overflow-x-hidden overflow-y-auto pt-[max(58px,calc(env(safe-area-inset-top)+24px))] pb-[110px]"
          style={{ maskImage: `url("${contentMask}")`, WebkitMaskImage: `url("${contentMask}")`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskMode: "luminance" }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: galaxyZoom ? 8 : 0 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.3, delay: galaxyZoom ? 0.5 : 0, ease: "easeOut" } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            >
              {tab === "home" && <HomePage health={health} healthError={healthError} onAsk={() => setTab("search")} />}
              {tab === "search" && <ComingNext title="Search" note="Ask your archive. Built in the next step." />}
              {tab === "folders" && <ComingNext title="Folders" note="Seven glass fragments. Built in the next step." />}
              {tab === "settings" && <ComingNext title="Settings" note="Local AI status and placeholders. Built in a later step." />}
            </motion.div>
          </AnimatePresence>
        </main>

        <TabBar active={tab} onChange={setTab} />
      </div>
    </div>
  );
}
