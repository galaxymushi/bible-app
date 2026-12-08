import { useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icons";
import { t, type Lang } from "../lib/i18n";
import { formatDate, loadBook, loadIndex, todayPlan, type BibleLang } from "../lib/bible";
import type { Store } from "../lib/storage";

type Props = {
  store: Store;
  onRead: (slug: string, bookName: string, chapter: number) => void;
  onPrayer: () => void;
  onLibrary: () => void;
  onSettings: () => void;
};

export function Home({ store, onRead, onPrayer, onLibrary, onSettings }: Props) {
  const plan = useMemo(todayPlan, []);
  const lang = (store.settings.language ?? "en") as Lang;
  const [verseText, setVerseText] = useState<string>("");
  const [chapters, setChapters] = useState<number>(
    store.progress?.chapter ?? plan.chapter,
  );

  useEffect(() => {
    let alive = true;
    const lang = (store.settings.language ?? "en") as BibleLang;
    Promise.all([loadBook(plan.slug, lang), loadIndex(lang)])
      .then(([book, index]) => {
        if (!alive) return;
        const verses = book.chapters[plan.chapter - 1] ?? [];
        const pick = verses[33] ?? verses[0] ?? "";
        setVerseText(pick);
        const meta = index.books.find((b) => b.slug === plan.slug);
        if (meta) setChapters(meta.chapters);
      })
      .catch(() => alive && setVerseText(""));
    return () => {
      alive = false;
    };
  }, [plan, store.settings.language]);

  const progress = store.progress;
  const bookmarks = store.bookmarks.length;
  const prayers = store.prayers.length;

  return (
    <>
      <div className="navrow">
        <span className="date">{formatDate()}</span>
        <div className="actions">
          <button className="icon-btn" onClick={onLibrary} aria-label={t(lang, "library.title")}>
            <Icon name="search" size={19} />
          </button>
          <button className="icon-btn" onClick={onSettings} aria-label={t(lang, "settings.title")}>
            <Icon name="more" size={19} />
          </button>
        </div>
      </div>

      <div className="scroll">
        <h1 className="h1" style={{ marginBottom: 14 }}>
          {t(lang, "home.title")}
        </h1>
        <hr className="rule" />

        <p className="caption section-label">{t(lang, "home.verseOfDay")}</p>
        <div className="verse-block">
          <p className="h3" style={{ fontStyle: "italic" }}>
            &ldquo;{verseText || "Loading…"}&rdquo;
          </p>
          <span className="ref">
            {plan.name} {plan.chapter}:{verseText ? (plan.slug === "john" ? 34 : 1) : 1} · {store.settings.language === "sw" ? t(lang, "home.sruv") : t(lang, "home.kjv")}
          </span>
        </div>

        <p className="caption section-label">{t(lang, "home.continueReading")}</p>
        <div className="card">
          <div className="card-head" style={{ justifyContent: "flex-end" }}>
            <span className="caption">{chapters} {t(lang, "home.chapters")}</span>
          </div>
          <h2 className="h1" style={{ fontSize: 30, margin: "10px 0 8px" }}>
            {progress ? progress.bookName : plan.name} {progress?.chapter ?? plan.chapter}
          </h2>
          <p className="small" style={{ margin: "0 0 14px" }}>
            {progress
              ? t(lang, "home.pickup", { chapter: progress.chapter, verse: progress.verse })
              : `${plan.blurb} · about 4 minutes, with read-aloud.`}
          </p>
          <button
            className="btn"
            onClick={() =>
              onRead(
                progress?.book ?? plan.slug,
                progress?.bookName ?? plan.name,
                progress?.chapter ?? plan.chapter,
              )
            }
          >
            {t(lang, "home.readChapter")}
            <Icon name="chevronRight" size={17} strokeWidth={2.2} />
          </button>
        </div>

        <div className="card" style={{ padding: "6px 16px" }}>
          <button className="row" onClick={onPrayer} style={{ alignItems: "center" }}>
            <span className="row-between" style={{ gap: 12 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(143,184,168,0.14)",
                  color: "var(--accent)",
                }}
              >
                <Icon name="droplet" size={17} />
              </span>
              <span className="stack gap-4" style={{ alignItems: "flex-start" }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{t(lang, "home.prayerDevotion")}</span>
                <span className="small" style={{ fontSize: 13 }}>
                  {t(lang, "home.savedStreak", { prayers, streak: store.streak.count })}
                </span>
              </span>
            </span>
            <Icon name="chevronRight" size={18} color="var(--muted)" />
          </button>
        </div>

        <p className="caption section-label">{t(lang, "home.kept")}</p>
        <div className="group">
          <button className="row" onClick={onLibrary}>
            <span className="row-between" style={{ gap: 10 }}>
              <Icon name="bookmark" size={17} color="var(--primary)" />
              <span>{t(lang, "home.bookmarks")}</span>
            </span>
            <span className="value">{bookmarks}</span>
          </button>
          <button className="row" onClick={onLibrary}>
            <span className="row-between" style={{ gap: 10 }}>
              <Icon name="book" size={17} color="var(--primary)" />
              <span>{t(lang, "home.highlights")}</span>
            </span>
            <span className="value">{Object.keys(store.highlights).length}</span>
          </button>
        </div>
      </div>
    </>
  );
}
