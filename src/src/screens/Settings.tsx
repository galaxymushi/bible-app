import { useEffect, useState } from "react";
import { Icon } from "../components/Icons";
import {
  SAMPLE_VERSE,
  TONES,
  speak,
  stopSpeaking,
  studioAvailable,
  toneById,
  useVoices,
} from "../lib/tts";
import { defaultStore, type Store } from "../lib/storage";
import { checkForUpdate, APP_VERSION } from "../lib/updates";
import { t, type Lang } from "../lib/i18n";
import {
  scheduleDailyReminder,
  cancelDailyReminder,
  requestNotificationPermission,
} from "../lib/notifications";
import {
  setOsFocusLock,
  openAccessibilitySettings,
  focusLockSupported,
} from "../lib/focusLock";

type Props = {
  store: Store;
  update: (fn: (s: Store) => Store) => void;
};

const SPEEDS = [0.8, 1, 1.25, 1.5];
const SIZES = [17, 19, 21, 23];

export function Settings({ store, update }: Props) {
  const { settings } = store;
  const voices = useVoices(settings.language);
  const [previewing, setPreviewing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => stopSpeaking, []);

  const setSettings = (patch: Partial<Store["settings"]>) =>
    update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  const cycleSize = (step: number) => {
    const i = SIZES.indexOf(settings.fontSize);
    const next = SIZES[Math.min(SIZES.length - 1, Math.max(0, i + step))];
    setSettings({ fontSize: next });
  };

  const cycleSpeed = () => {
    const i = SPEEDS.indexOf(settings.speed);
    setSettings({ speed: SPEEDS[(i + 1) % SPEEDS.length] });
  };

  const preview = () => {
    if (previewing) {
      stopSpeaking();
      setPreviewing(false);
      return;
    }
    stopSpeaking();
    setPreviewing(true);
    speak({
      text: SAMPLE_VERSE,
      tone: settings.voiceTone,
      engine: settings.voiceEngine,
      speed: settings.speed,
      voiceURI: settings.voiceURI,
      onEnd: () => setPreviewing(false),
      onError: () => setPreviewing(false),
    });
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bible-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    if (!window.confirm(t(lang, "settings.resetConfirm"))) return;
    update(() => JSON.parse(JSON.stringify(defaultStore)) as Store);
  };

  const studio = settings.voiceEngine === "studio";
  const lang = (settings.language ?? "en") as Lang;
  const L = lang;

  return (
    <>
      <div className="navrow">
        <span className="caption">{t(lang, "settings.version")}</span>
      </div>
      <div className="scroll">
        <h1 className="h1" style={{ margin: "4px 0 20px" }}>
          {t(lang, "settings.title")}
        </h1>

        <p className="caption">{t(lang, "settings.reading")}</p>
        <div className="group" style={{ marginTop: 8 }}>
          <div className="row">
            <span>{t(lang, "settings.textSize")}</span>
            <span className="row-between" style={{ gap: 6 }}>
              <button
                className="icon-btn"
                onClick={() => cycleSize(-1)}
                aria-label="Smaller text"
                disabled={settings.fontSize === SIZES[0]}
                style={{ opacity: settings.fontSize === SIZES[0] ? 0.35 : 1 }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>A−</span>
              </button>
              <span className="value" style={{ minWidth: 32, textAlign: "center" }}>
                {settings.fontSize}pt
              </span>
              <button
                className="icon-btn"
                onClick={() => cycleSize(1)}
                aria-label="Larger text"
                disabled={settings.fontSize === SIZES[SIZES.length - 1]}
                style={{
                  opacity: settings.fontSize === SIZES[SIZES.length - 1] ? 0.35 : 1,
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 600 }}>A+</span>
              </button>
            </span>
          </div>

          <div className="row">
            <span>{t(lang, "settings.continueVerse")}</span>
            <button
              className="switch"
              data-on={settings.autoAdvance}
              onClick={() => setSettings({ autoAdvance: !settings.autoAdvance })}
              aria-pressed={settings.autoAdvance}
              aria-label="Continue to next verse"
            >
              <i />
            </button>
          </div>

          <div className="row">
            <span>
              {t(lang, "settings.bibleLanguage")}
              <span className="row-sub">{lang === "sw" ? "Swahili (SRUV)" : "English (KJV)"}</span>
            </span>
            <div className="segment" style={{ margin: 0 }}>
              <button data-on={lang === "en"} onClick={() => setSettings({ language: "en" })}>
                English
              </button>
              <button data-on={lang === "sw"} onClick={() => setSettings({ language: "sw" })}>
                Swahili
              </button>
            </div>
          </div>
        </div>

        <p className="caption section-label">{t(lang, "settings.voice")}</p>
        <div className="group">
          <div className="row">
            <span>
              {t(lang, "settings.aiStudio")}
              <span className="row-sub">{t(lang, "settings.aiStudioSub")}</span>
            </span>
            <button
              className="switch"
              data-on={studio}
              onClick={() => setSettings({ voiceEngine: studio ? "device" : "studio" })}
              aria-pressed={studio}
              aria-label="AI studio voice"
            >
              <i />
            </button>
          </div>

          <button className="row" onClick={cycleSpeed}>
            <span>{t(lang, "settings.readSpeed")}</span>
            <span className="value">{settings.speed}×</span>
          </button>

          {!studio && (
            <div className="row">
              <span>{t(lang, "settings.deviceVoice")}</span>
              <select
                value={settings.voiceURI ?? ""}
                onChange={(e) => setSettings({ voiceURI: e.target.value || null })}
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 7,
                  padding: "7px 8px",
                  fontSize: 13,
                  color: "var(--text)",
                  maxWidth: 168,
                }}
                aria-label="Read-aloud voice"
              >
                <option value="">{t(lang, "settings.deviceDefault")}</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {studio && (
          <>
            <p className="caption" style={{ margin: "12px 2px 8px" }}>
              {t(lang, "settings.tone")}
            </p>
            <div className="tone-grid">
              {TONES.map((item) => (
                <button
                  key={item.id}
                  className="tone-card"
                  data-on={settings.voiceTone === item.id}
                  onClick={() => {
                    stopSpeaking();
                    setPreviewing(false);
                    setSettings({ voiceTone: item.id });
                  }}
                  aria-pressed={settings.voiceTone === item.id}
                >
                  <span className="tone-name">
                    {item.name}
                    {settings.voiceTone === item.id && (
                      <Icon name="check" size={13} strokeWidth={2.4} />
                    )}
                  </span>
                  <span className="tone-blurb">{item.blurb}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="group" style={{ marginTop: 12 }}>
          <button
            className="row"
            onClick={preview}
            style={{ color: "var(--primary)" }}
          >
            <span>{previewing ? t(lang, "settings.playing") : t(lang, "settings.hearVoice")}</span>
            <Icon name={previewing ? "pause" : "speaker"} size={17} />
          </button>
        </div>
        <p className="small" style={{ fontSize: 12, margin: "8px 2px 0" }}>
          {studio
            ? `Psalm 23:1 read in the ${toneById(settings.voiceTone).name.toLowerCase()} tone.`
            : t(lang, "settings.deviceVoice")}
          {studio && !studioAvailable() && " No AI key in this build."}
        </p>

        <p className="caption section-label">{t(lang, "settings.prayer")}</p>
        <div className="group">
          <div className="row">
            <span>{t(lang, "settings.dailyReminder")}</span>
            <button
              className="switch"
              data-on={settings.reminder}
              onClick={async () => {
                const next = !settings.reminder;
                setSettings({ reminder: next });
                if (next) {
                  const granted = await requestNotificationPermission();
                  if (granted) {
                    await scheduleDailyReminder();
                    alert("Daily reminder scheduled for 8:00 AM.");
                  } else {
                    alert("Notification permission denied. Enable notifications for Bible in Android settings.");
                    setSettings({ reminder: false });
                  }
                } else {
                  await cancelDailyReminder();
                }
              }}
              aria-pressed={settings.reminder}
              aria-label="Daily reminder"
            >
              <i />
            </button>
          </div>
          <div className="row">
            <span className="small" style={{ fontSize: 13 }}>
              {t(lang, "settings.streak")}
            </span>
            <span className="value">{store.streak.count} {t(lang, "settings.days")}</span>
          </div>
        </div>
        {settings.reminder && (
          <p className="small" style={{ fontSize: 12, margin: "8px 2px 0" }}>
            {t(lang, "settings.reminderNote")}
          </p>
        )}

        <p className="caption section-label">{t(lang, "settings.focus")}</p>
        <div className="group">
          <div className="row">
            <span>
              {t(lang, "settings.focusLock")}
              <span className="row-sub">{t(lang, "settings.focusSub")}</span>
            </span>
            <button
              className="switch"
              data-on={settings.focusMode}
              onClick={async () => {
                const next = !settings.focusMode;
                setSettings({ focusMode: next });
                if (focusLockSupported()) await setOsFocusLock(next);
              }}
              aria-pressed={settings.focusMode}
              aria-label="Focus lock"
            >
              <i />
            </button>
          </div>
          {focusLockSupported() && (
            <div className="row">
              <span>
                Block other apps (OS)
                <span className="row-sub">Native accessibility service</span>
              </span>
              <button
                className="btn ghost"
                style={{ height: 34, fontSize: 12, padding: "0 10px" }}
                onClick={async () => {
                  await setOsFocusLock(true);
                  await openAccessibilitySettings();
                }}
              >
                Enable
              </button>
            </div>
          )}
        </div>

        <p className="caption section-label">{t(lang, "settings.data")}</p>
        <div className="group">
          <button className="row" style={{ color: "var(--primary)" }} onClick={exportData}>
            <span>{t(lang, "settings.export")}</span>
            <Icon name="share" size={17} />
          </button>
          <button className="row" style={{ color: "#e08b7a" }} onClick={reset}>
            <span>{t(lang, "settings.reset")}</span>
            <Icon name="trash" size={17} />
          </button>
        </div>

        <p className="caption section-label">{t(lang, "settings.about")}</p>
        <div className="group">
          <div className="row">
            <span>{t(lang, "settings.translation")}</span>
            <span className="value">
              {lang === "sw" ? "SRUV (Swahili)" : "KJV (English)"} · public domain
            </span>
          </div>
          <div className="row">
            <span>{t(lang, "settings.offlineText")}</span>
            <span className="value">66 books · 4.2 MB</span>
          </div>
          <div className="row">
            <span>{t(lang, "settings.prayersKept")}</span>
            <span className="value">{store.prayers.length}</span>
          </div>
          <div className="row">
            <span>App version</span>
            <span className="value">{APP_VERSION}</span>
          </div>
          <button
            className="row"
            style={{ color: "var(--primary)" }}
            disabled={checkingUpdate}
            onClick={async () => {
              setCheckingUpdate(true);
              const info = await checkForUpdate();
              setCheckingUpdate(false);
              if (info.available) {
                if (window.confirm(`New version ${info.latest} available. Open download page?`)) {
                  window.open(info.url, "_blank");
                }
              } else {
                alert(`You are up to date (v${APP_VERSION}).`);
              }
            }}
          >
            <span>{checkingUpdate ? "Checking…" : "Check for updates"}</span>
            <Icon name="chevronRight" size={17} />
          </button>
        </div>

        <p className="small" style={{ fontSize: 12, marginTop: 18 }}>
          KJV is public domain everywhere except the United Kingdom, where it is
          under Crown copyright.
        </p>
      </div>
    </>
  );
}
