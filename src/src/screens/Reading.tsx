import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "../components/Icons";
import { t, type Lang } from "../lib/i18n";
import { AskPanel } from "../components/AskPanel";
import { aiEnabled } from "../lib/ai";
import { loadBook, type BibleLang } from "../lib/bible";
import {
  prefetch,
  speak,
  speechSupported,
  stopSpeaking,
  TONES,
  toneById,
} from "../lib/tts";
import { verseKey, dayKey, type HighlightColor, type Store } from "../lib/storage";
import { useRecorder } from "../lib/voice";
import { transcribeAudio } from "../lib/ai";
import { aiEnabled } from "../lib/ai";

type Props = {
  slug: string;
  bookName: string;
  chapter: number;
  store: Store;
  update: (fn: (s: Store) => Store) => void;
  onBack: () => void;
  onOpenChapter: (chapter: number) => void;
  autoPlay?: boolean;
};

const SPEEDS = [0.8, 1, 1.25, 1.5];
const SIZES = [17, 19, 21, 23];

export function Reading({
  slug,
  bookName,
  chapter,
  store,
  update,
  onBack,
  onOpenChapter,
  autoPlay = false,
}: Props) {
  const [verses, setVerses] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [active, setActive] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const autoPlayedRef = useRef(false);
  const forceAdvanceRef = useRef(false);
  const rec = useRecorder();
  const [voiceErr, setVoiceErr] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrolledToEndRef = useRef(false);

  const verseRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  const settings = store.settings;
  const lang = (settings.language ?? "en") as Lang;

  useEffect(() => {
    let alive = true;
    setVerses([]);
    setError(false);
    scrolledToEndRef.current = false;
    loadBook(slug, settings.language as BibleLang)
      .then((book) => {
        if (!alive) return;
        setVerses(book.chapters[chapter - 1] ?? []);
      })
      .catch(() => alive && setError(true));
    update((s) => ({
      ...s,
      progress: {
        book: slug,
        bookName,
        chapter,
        verse:
          s.progress?.book === slug && s.progress.chapter === chapter
            ? s.progress.verse
            : 1,
      },
    }));
    setSelected(null);
    setActive(1);
    return () => {
      alive = false;
    };
    // `update` is stable, so this only re-runs when the chapter changes.
  }, [slug, chapter, bookName, update, settings.language]);

  useEffect(() => stopSpeaking, []);

      const speakVerse = useCallback(
    (n: number) => {
      const text = verses[n - 1];
      if (!text) return;
      setStudioError(null);
      setActive(n);
      setPlaying(true);
      setPreparing(true);
      const next = verses[n] ?? "";
      const ok = speak({
        text,
        tone: settings.voiceTone,
        engine: settings.voiceEngine,
        speed: settings.speed,
        voiceURI: settings.voiceURI,
        language: settings.language,
        onStart: () => {
          setPreparing(false);
          if (next) prefetch(next, settings.voiceTone, settings.language);
        },
        onEnd: () => {
          setPreparing(false);
          if (n >= verses.length) {
            setPlaying(false);
            if (store.settings.focusMode) {
              update((s) => ({ ...s, focusCompleted: dayKey() }));
            }
            return;
          }
          if (!settings.autoAdvance && !forceAdvanceRef.current) {
            setPlaying(false);
            return;
          }
          speakVerse(n + 1);
        },
        onError: () => {
          setPreparing(false);
          setPlaying(false);
        },
        onStudioError: (err) => {
          setStudioError(err);
        },
      });
      if (!ok) {
        setPreparing(false);
        setPlaying(false);
      }
    },
    [
      verses,
      settings.speed,
      settings.voiceURI,
      settings.voiceEngine,
      settings.voiceTone,
      settings.language,
      settings.autoAdvance,
    ],
  );

  // Auto-play on unlock: force the user to listen to today's verse.
  useEffect(() => {
    if (!autoPlay || autoPlayedRef.current || verses.length === 0) return;
    autoPlayedRef.current = true;
    forceAdvanceRef.current = true;
    speakVerse(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, verses.length]);

  const togglePlay = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      setPreparing(false);
    } else {
      speakVerse(active);
    }
  };

  const runVoiceCommand = (spoken: string) => {
    const cmd = spoken.toLowerCase().trim();
    if (/soma|read|start|anza|play/.test(cmd)) {
      if (!playing) speakVerse(active);
      return;
    }
    if (/simamisha|stop|pause|sitisha/.test(cmd)) {
      stopSpeaking();
      setPlaying(false);
      setPreparing(false);
      return;
    }
    if (/fuat|next|inayofuata|forward/.test(cmd)) {
      speakVerse(Math.min(verses.length, active + 1));
      return;
    }
    if (/pita|prev|previous|iliyopita|back/.test(cmd)) {
      speakVerse(Math.max(1, active - 1));
      return;
    }
    if (/rudia|repeat|again/.test(cmd)) {
      speakVerse(active);
      return;
    }
    if (/nimesoma|finished|done|maliza|complete/.test(cmd)) {
      update((s) => ({ ...s, focusCompleted: dayKey() }));
      return;
    }
    // Unknown: treat as a question → open Ask? Just ignore with error.
    setVoiceErr(`Not recognized: "${spoken}"`);
  };

  const toggleMicVoice = async () => {
    setVoiceErr(null);
    if (rec.recording) {
      const blob = await rec.stop();
      if (!blob) return;
      try {
        const spoken = await transcribeAudio(blob);
        runVoiceCommand(spoken);
      } catch (e) {
        setVoiceErr(e instanceof Error ? e.message : "Transcription failed.");
      }
    } else {
      const ok = await rec.start();
      if (!ok) setVoiceErr(rec.error);
    }
  };

  const cycleTone = () => {
    const ids = TONES.map((t) => t.id);
    const i = ids.indexOf(settings.voiceTone);
    update((s) => ({
      ...s,
      settings: { ...s.settings, voiceTone: ids[(i + 1) % ids.length] },
    }));
  };

  // Changing tone while it reads replays this verse in the new voice.
  const lastTone = useRef(settings.voiceTone);
  useEffect(() => {
    if (lastTone.current === settings.voiceTone) return;
    lastTone.current = settings.voiceTone;
    if (playing) speakVerse(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.voiceTone]);

  useEffect(() => {
    verseRefs.current[active]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [active]);

  const highlighted = (n: number) => store.highlights[verseKey(slug, chapter, n)];
  const isBookmarked = (n: number) =>
    store.bookmarks.some((b) => verseKey(b.book, b.chapter, b.verse) === verseKey(slug, chapter, n));

  const toggleHighlight = (n: number, color: HighlightColor) => {
    const key = verseKey(slug, chapter, n);
    update((s) => {
      const next = { ...s.highlights };
      if (next[key]?.color === color) delete next[key];
      else next[key] = { color, at: Date.now() };
      return { ...s, highlights: next };
    });
  };

  const toggleBookmark = (n: number) => {
    const key = verseKey(slug, chapter, n);
    update((s) => {
      const existing = s.bookmarks.find(
        (b) => verseKey(b.book, b.chapter, b.verse) === key,
      );
      if (existing)
        return { ...s, bookmarks: s.bookmarks.filter((b) => b !== existing) };
      return {
        ...s,
        bookmarks: [
          {
            book: slug,
            bookName,
            chapter,
            verse: n,
            text: verses[n - 1] ?? "",
            at: Date.now(),
          },
          ...s.bookmarks,
        ],
      };
    });
  };

  const shareVerse = async (n: number) => {
    const text = `“${verses[n - 1]}” — ${bookName} ${chapter}:${n} (KJV)`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* user dismissed the share sheet */
    }
  };

  const cycleSize = () => {
    const i = SIZES.indexOf(settings.fontSize);
    const next = SIZES[(i + 1) % SIZES.length];
    update((s) => ({ ...s, settings: { ...s.settings, fontSize: next } }));
  };

  const progress = verses.length ? (active / verses.length) * 100 : 0;

  const focusLocked =
    settings.focusMode && store.focusCompleted !== dayKey();

  return (
    <>
      {focusLocked && (
        <div
          style={{
            margin: "0 22px 6px",
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(240,192,74,0.12)",
            border: "1px solid rgba(240,192,74,0.35)",
            fontSize: 12,
            color: "var(--primary)",
            textAlign: "center",
          }}
        >
          {t(lang, "reading.lockedBanner")}
        </div>
      )}
      <div className="navrow" style={{ paddingBottom: 2 }}>
        <button className="back" onClick={onBack}>
          <Icon name="chevronLeft" size={21} color="var(--primary)" />
          {t(lang, "reading.back")}
        </button>
        <div className="actions">
          {aiEnabled && (
            <button
              className="icon-btn"
              onClick={() => setAskOpen(true)}
              aria-label={t(lang, "reading.ask")}
            >
              <Icon name="sparkle" size={18} color="var(--primary)" />
            </button>
          )}
          <button className="icon-btn" onClick={cycleSize} aria-label={t(lang, "reading.textSize")}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Aa</span>
          </button>
          <button
            className="icon-btn"
            onClick={() => shareVerse(active)}
            aria-label={t(lang, "reading.share")}
          >
            <Icon name="share" size={18} />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="scroll"
        style={{ paddingTop: 0 }}
        onScroll={() => {
          const el = scrollRef.current;
          if (!el || scrolledToEndRef.current) return;
          const nearBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          if (nearBottom) {
            scrolledToEndRef.current = true;
            if (settings.focusMode) {
              update((s) => ({ ...s, focusCompleted: dayKey() }));
            }
          }
        }}
      >
        <p className="caption" style={{ marginTop: 0 }}>
          {bookName.toUpperCase()} · {settings.language === "sw" ? t(lang, "home.sruv") : t(lang, "home.kjv")}
        </p>
        <h1 className="h3" style={{ fontSize: 22, margin: "2px 0 12px" }}>
          {t(lang, "reading.chapter", { n: chapter })}
        </h1>
        <hr className="rule" style={{ marginBottom: 16 }} />

        {error && <p className="empty">{t(lang, "reading.loadError")}</p>}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            fontSize: settings.fontSize,
          }}
        >
          {verses.map((text, i) => {
            const n = i + 1;
            const hl = highlighted(n);
            return (
              <p
                key={n}
                ref={(el) => {
                  verseRefs.current[n] = el;
                }}
                className="verse"
                data-hl={hl?.color}
                data-active={playing && active === n}
                style={{ fontSize: settings.fontSize, margin: 0 }}
                onClick={() => setSelected(selected === n ? null : n)}
              >
                <span className="vnum">{n}</span>
                {text}
              </p>
            );
          })}
        </div>

        <div className="row-between" style={{ marginTop: 22, gap: 10 }}>
          <button
            className="btn ghost"
            disabled={chapter <= 1}
            style={{ opacity: chapter <= 1 ? 0.4 : 1 }}
            onClick={() => onOpenChapter(chapter - 1)}
          >
            <Icon name="chevronLeft" size={16} />
            Chapter {chapter - 1}
          </button>
          <button className="btn ghost" onClick={() => onOpenChapter(chapter + 1)}>
            Chapter {chapter + 1}
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>

      <div className="player">
        <div className="row-between">
          <button
            className="player-tone"
            onClick={cycleTone}
            aria-label={`Voice tone: ${toneById(settings.voiceTone).name}. Tap to change.`}
          >
            <Icon name="speaker" size={13} strokeWidth={1.9} />
            <span className="caption">
              {settings.voiceEngine === "studio" ? "Studio" : "Device"} ·{" "}
              {toneById(settings.voiceTone).name}
            </span>
          </button>
          <span className="caption" style={{ color: "var(--primary)" }}>
            {verses.length ? `${active} / ${verses.length}` : "—"}
          </span>
        </div>
        <div className="player-row" style={{ marginTop: 6 }}>
          <button
            className="icon-btn"
            onClick={() => speakVerse(Math.max(1, active - 1))}
            aria-label={t(lang, "reading.prevVerse")}
          >
            <Icon name="prev" size={22} />
          </button>
          <button
            className="play-btn"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : t(lang, "reading.startRead")}
          >
            <Icon name={playing ? "pause" : "play"} size={24} strokeWidth={2} />
          </button>
          <button
            className="icon-btn"
            onClick={() => speakVerse(Math.min(verses.length, active + 1))}
            aria-label={t(lang, "reading.nextVerse")}
          >
            <Icon name="next" size={22} />
          </button>
        </div>
        {aiEnabled && (
          <button
            className="btn ghost"
            style={{ marginTop: 8, height: 34, fontSize: 12 }}
            onClick={toggleMicVoice}
            aria-label="Voice command"
          >
            <Icon name="speaker" size={14} />
            {rec.recording ? "Listening… tap to stop" : "Voice command"}
          </button>
        )}
        {voiceErr && (
          <p className="small" style={{ fontSize: 11, textAlign: "center", margin: "4px 0 0", color: "#e08b7a" }}>
            {voiceErr}
          </p>
        )}
        <div className="track">
          <span style={{ width: `${progress}%` }} />
        </div>
        {settings.focusMode && (
          <button
            className="btn ghost"
            style={{ marginTop: 10, fontSize: 13, height: 38 }}
            onClick={() => update((s) => ({ ...s, focusCompleted: dayKey() }))}
          >
            {t(lang, "reading.finishReading")}
          </button>
        )}
        {studioError && (
          <p className="small" style={{ fontSize: 11, textAlign: "center", margin: "6px 0 0", color: "#e08b7a" }}>
            AI voice failed: {studioError} — using device voice.
          </p>
        )}
        <p className="small" style={{ fontSize: 12, textAlign: "center", margin: "8px 0 0" }}>
          {preparing
            ? t(lang, "reading.preparing")
            : t(lang, "reading.speedVoice", { speed: settings.speed, tone: toneById(settings.voiceTone).name })}
          {settings.focusMode && ` · ${t(lang, "reading.finishToUnlock")}`}
          {!speechSupported() && ` · ${t(lang, "reading.notSupported")}`}
        </p>
      </div>

      <AnimatePresence>
        {askOpen && (
          <AskPanel
            bookName={bookName}
            chapter={chapter}
            verses={verses}
            lang={lang}
            onClose={() => setAskOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected !== null && (
          <motion.div
            className="chipbar"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <span className="ref">
              {bookName} {chapter}:{selected}
            </span>
            <button
              className="chip"
              style={{ background: "#f0c04a" }}
              onClick={() => toggleHighlight(selected, "yellow")}
              aria-label="Highlight yellow"
            />
            <button
              className="chip"
              style={{ background: "#8fb8a8" }}
              onClick={() => toggleHighlight(selected, "sage")}
              aria-label="Highlight sage"
            />
            <button
              className="icon-btn"
              style={{ width: 34, height: 30 }}
              onClick={() => toggleBookmark(selected)}
              aria-label="Bookmark verse"
            >
              <Icon
                name="bookmark"
                size={19}
                color={isBookmarked(selected) ? "var(--primary)" : "var(--muted)"}
              />
            </button>
            <button
              className="icon-btn"
              style={{ width: 34, height: 30 }}
              onClick={() => shareVerse(selected)}
              aria-label="Share verse"
            >
              <Icon name="share" size={18} color="var(--muted)" />
            </button>
            <button
              className="icon-btn"
              style={{ width: 30, height: 30 }}
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <Icon name="x" size={17} color="var(--muted)" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
