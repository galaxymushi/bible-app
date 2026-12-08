import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { StatusBar } from "./components/StatusBar";
import { TabBar, tabDirection, type TabId } from "./components/TabBar";
import { Home } from "./screens/Home";
import { Library } from "./screens/Library";
import { Reading } from "./screens/Reading";
import { Prayer } from "./screens/Prayer";
import { Settings } from "./screens/Settings";
import { Welcome } from "./screens/Welcome";
import { loadIndex, todayPlan, type BibleIndex, type BibleLang } from "./lib/bible";
import { useStore, dayKey } from "./lib/storage";
import { consumeUnlockTrigger, focusLockSupported } from "./lib/focusLock";
import { checkForUpdate, type UpdateInfo } from "./lib/updates";

type Overlay =
  | { kind: "reading"; slug: string; bookName: string; chapter: number }
  | { kind: "prayer" }
  | null;

const tabMotion = {
  enter: () => ({ opacity: 0 }),
  center: { opacity: 1 },
  exit: () => ({ opacity: 0 }),
};

export default function App() {
  const { store, update } = useStore();
  const [tab, setTab] = useState<TabId>("home");
  const [direction, setDirection] = useState(0);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [unlockMode, setUnlockMode] = useState(false);
  const [index, setIndex] = useState<BibleIndex | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);

  const focusLocked =
    store.settings.focusMode && store.focusCompleted !== dayKey();
  const plan = todayPlan();

  useEffect(() => {
    loadIndex((store.settings.language ?? "en") as BibleLang)
      .then(setIndex)
      .catch(() => setIndex(null));
  }, [store.settings.language]);

  useEffect(() => {
    let alive = true;
    checkForUpdate().then((info) => {
      if (alive) setUpdateInfo(info);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (focusLocked && !overlay) {
      setOverlay({
        kind: "reading",
        slug: plan.slug,
        bookName: plan.name,
        chapter: plan.chapter,
      });
    }
  }, [focusLocked, overlay, plan.slug, plan.name, plan.chapter]);

  // Poll for phone-unlock trigger (native) and open today's reading.
  useEffect(() => {
    if (!focusLockSupported()) return;
    let alive = true;
    const check = async () => {
      if (!alive) return;
      const triggered = await consumeUnlockTrigger();
      if (triggered && alive) {
        setUnlockMode(true);
        setOverlay({
          kind: "reading",
          slug: plan.slug,
          bookName: plan.name,
          chapter: plan.chapter,
        });
      }
    };
    const id = setInterval(check, 2000);
    check();
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [plan.slug, plan.name, plan.chapter]);

  const openReading = (slug: string, bookName: string, chapter: number) =>
    setOverlay({ kind: "reading", slug, bookName, chapter });

  const closeOverlay = () => { setOverlay(null); setUnlockMode(false); };

  if (!store.settings.seenWelcome) {
    return (
      <div className="app">
        <StatusBar />
        <Welcome store={store} update={update} />
      </div>
    );
  }

  return (
    <div className="app">
      <StatusBar />

      {updateInfo?.available && (
        <a
          href={updateInfo.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "block",
            margin: "4px 16px 0",
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(240,192,74,0.16)",
            border: "1px solid rgba(240,192,74,0.4)",
            color: "var(--primary)",
            fontSize: 12,
            fontWeight: 600,
            textAlign: "center",
            textDecoration: "none",
          }}
        >
          New version {updateInfo.latest} available — tap to download
        </a>
      )}

      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={tab}
            className="screen"
            custom={direction}
            variants={tabMotion}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
            style={{ position: "absolute", inset: 0 }}
          >
            {tab === "home" && (
              <Home
                store={store}
                onRead={openReading}
                onPrayer={() => setOverlay({ kind: "prayer" })}
                onLibrary={() => {
                  setDirection(tabDirection("home", "library"));
                  setTab("library");
                }}
                onSettings={() => {
                  setDirection(tabDirection("home", "settings"));
                  setTab("settings");
                }}
              />
            )}
            {tab === "library" && (
              <Library index={index} store={store} onRead={openReading} />
            )}
            {tab === "settings" && <Settings store={store} update={update} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {!focusLocked && (
        <TabBar
          active={tab}
          lang={(store.settings.language ?? "en") as "en" | "sw"}
          onChange={(next) => {
            setDirection(tabDirection(tab, next));
            setTab(next);
          }}
        />
      )}

      <AnimatePresence>
        {overlay?.kind === "prayer" && (
          <motion.div
            key="backdrop"
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeOverlay}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {overlay?.kind === "reading" && (
          <motion.div
            key="reading"
            className="sheet"
            style={{ borderRadius: 0 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <StatusBar />
            <Reading
              slug={overlay.slug}
              bookName={overlay.bookName}
              chapter={overlay.chapter}
              store={store}
              update={update}
              onBack={focusLocked ? () => {} : closeOverlay}
              onOpenChapter={(chapter) =>
                setOverlay({ ...overlay, chapter: Math.max(1, chapter) })
              }
              autoPlay={unlockMode}
            />
          </motion.div>
        )}

        {overlay?.kind === "prayer" && (
          <motion.div
            key="prayer"
            className="sheet"
            style={{ height: "93%" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Prayer store={store} update={update} onClose={closeOverlay} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
