import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Icon } from "./Icons";
import { askChat, transcribeAudio, type Turn } from "../lib/ai";
import { aiEnabled } from "../lib/ai";
import { useRecorder } from "../lib/voice";
import { t, type Lang } from "../lib/i18n";

type Props = {
  bookName: string;
  chapter: number;
  verses: string[];
  onClose: () => void;
  lang?: Lang;
};

export function AskPanel({ bookName, chapter, verses, onClose, lang = "en" }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceErr, setVoiceErr] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const rec = useRecorder();

  const toggleMic = async () => {
    setVoiceErr(null);
    if (rec.recording) {
      const blob = await rec.stop();
      if (!blob) return;
      try {
        const spoken = await transcribeAudio(blob);
        setInput(spoken);
        send(spoken);
      } catch (e) {
        setVoiceErr(e instanceof Error ? e.message : "Transcription failed.");
      }
    } else {
      await rec.start();
    }
  };

  const reference = `${bookName} ${chapter}`;
  const passage = verses.map((text, i) => `${i + 1}. ${text}`).join(" ");

  const send = async (question: string) => {
    const clean = question.trim();
    if (!clean || busy) return;
    setError(null);
    setInput("");
    setBusy(true);
    const history = turns;
    setTurns([...history, { role: "user", text: clean }]);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const answer = await askChat({
        question: clean,
        reference,
        passage,
        history,
        signal: controller.signal,
      });
      setTurns((prev) => [...prev, { role: "model", text: answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
      abort.current = null;
    }
  };

  const stop = () => {
    abort.current?.abort();
    setBusy(false);
  };

  return (
    <>
      <motion.div
        className="sheet-backdrop"
        style={{ zIndex: 28 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="ask"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
      >
        <div className="grabber" />
        <div className="ask-head">
          <div>
            <p className="caption" style={{ margin: 0 }}>
              {t(lang, "ask.header")}
            </p>
            <h2 className="h3" style={{ fontSize: 19, margin: "2px 0 0" }}>
              {t(lang, "ask.title", { ref: reference })}
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t(lang, "ask.close")}>
            <Icon name="x" size={18} color="var(--muted)" />
          </button>
        </div>

        <div className="ask-scroll">
          {turns.length === 0 && (
            <p className="small" style={{ margin: "4px 0 10px" }}>
              {t(lang, "ask.intro")}
            </p>
          )}

          {turns.map((turn, i) => (
            <div
              key={i}
              className={turn.role === "user" ? "bubble user" : "bubble"}
            >
              {turn.text}
            </div>
          ))}

          {busy && (
            <div className="bubble typing">
              <span />
              <span />
              <span />
            </div>
          )}

          {error && (
            <p className="small" style={{ color: "#e0836f", marginTop: 8 }}>
              {error}
            </p>
          )}
          {voiceErr && (
            <p className="small" style={{ color: "#e08b7a", marginTop: 8 }}>
              {voiceErr}
            </p>
          )}

          {turns.length === 0 && (
            <div className="suggest">
              {[1, 2, 3, 4].map((n) => {
                const s = t(lang, `ask.suggest${n}`);
                return (
                  <button key={s} className="pill" onClick={() => send(s)}>
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <form
          className="ask-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t(lang, "ask.placeholder", { ref: reference })}
            aria-label={t(lang, "ask.title", { ref: reference })}
            disabled={busy}
          />
          {busy ? (
            <button type="button" className="send" onClick={stop} aria-label={t(lang, "ask.stop")}>
              <Icon name="pause" size={18} strokeWidth={2} />
            </button>
          ) : (
            <>
              {aiEnabled && (
                <button
                  type="button"
                  className="send"
                  onClick={toggleMic}
                  aria-label="Speak"
                  style={{ background: rec.recording ? "#e08b7a" : undefined }}
                >
                  <Icon name="speaker" size={18} />
                </button>
              )}
              <button
                type="submit"
                className="send"
                disabled={!input.trim()}
                aria-label={t(lang, "ask.send")}
              >
                <Icon name="sparkle" size={18} />
              </button>
            </>
          )}
        </form>
      </motion.div>
    </>
  );
}
