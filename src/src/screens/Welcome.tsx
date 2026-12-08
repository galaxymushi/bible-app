import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Icon } from "../components/Icons";
import {
  SAMPLE_REF,
  SAMPLE_VERSE,
  TONES,
  speak,
  stopSpeaking,
  type ToneId,
} from "../lib/tts";
import type { Store } from "../lib/storage";
import { t, type Lang } from "../lib/i18n";

type Props = {
  store: Store;
  update: (fn: (s: Store) => Store) => void;
};

export function Welcome({ store, update }: Props) {
  const tone = store.settings.voiceTone;
  const lang = (store.settings.language ?? "en") as Lang;
  const [playing, setPlaying] = useState<ToneId | null>(null);

  useEffect(() => stopSpeaking, []);

  const choose = (id: ToneId) => {
    update((s) => ({ ...s, settings: { ...s.settings, voiceTone: id } }));
    stopSpeaking();
    setPlaying(id);
    speak({
      text: SAMPLE_VERSE,
      tone: id,
      engine: store.settings.voiceEngine,
      speed: store.settings.speed,
      voiceURI: store.settings.voiceURI,
      onEnd: () => setPlaying(null),
      onError: () => setPlaying(null),
      onStudioError: (err) => {
        setPlaying(null);
        alert(`AI voice failed: ${err}\n\nUsing device voice instead. Check your Gemini API key/quota.`);
      },
    });
  };

  const begin = () => {
    stopSpeaking();
    update((s) => ({ ...s, settings: { ...s.settings, seenWelcome: true } }));
  };

  return (
    <motion.div
      className="welcome"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="welcome-inner">
        <p className="caption">{t(lang, "welcome.brand")}</p>
        <h1 className="h1" style={{ fontSize: 46, marginTop: 6 }}>
          The Bible
        </h1>
        <p className="caption" style={{ marginTop: 10, letterSpacing: "0.22em" }}>
          {t(lang, "welcome.kjv")}
        </p>

        <hr className="rule" style={{ margin: "24px 0 22px" }} />

        <p className="welcome-verse">
          &ldquo;{SAMPLE_VERSE}&rdquo;
          <span>{t(lang, "welcome.sampleRef")}</span>
        </p>

        <p className="caption section-label" style={{ marginTop: 30 }}>
          {t(lang, "welcome.chooseVoice")}
        </p>
        <div className="tone-grid">
          {TONES.map((item) => (
            <button
              key={item.id}
              className="tone-card"
              data-on={tone === item.id}
              data-playing={playing === item.id}
              onClick={() => choose(item.id)}
              aria-pressed={tone === item.id}
            >
              <span className="tone-name">
                {item.name}
                {playing === item.id ? (
                  <span className="tone-live" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : tone === item.id ? (
                  <Icon name="check" size={13} strokeWidth={2.4} />
                ) : null}
              </span>
              <span className="tone-blurb">{item.blurb}</span>
            </button>
          ))}
        </div>
        <p className="small" style={{ marginTop: 12, fontSize: 12.5 }}>
          {t(lang, "welcome.tapTone")}
        </p>

        <button className="btn" onClick={begin} style={{ marginTop: 22 }}>
          {t(lang, "welcome.begin")}
          <Icon name="chevronRight" size={17} strokeWidth={2.2} />
        </button>
        <p
          className="caption"
          style={{ textAlign: "center", marginTop: 14, letterSpacing: "0.1em" }}
        >
          {t(lang, "welcome.books")}
        </p>
      </div>
    </motion.div>
  );
}
