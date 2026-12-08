import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "../components/Icons";
import { uid, type Store } from "../lib/storage";
import { t, type Lang } from "../lib/i18n";
import { useRecorder } from "../lib/voice";
import { transcribeAudio } from "../lib/ai";
import { aiEnabled } from "../lib/ai";

type Props = {
  store: Store;
  update: (fn: (s: Store) => Store) => void;
  onClose: () => void;
};

const PROMPTS_EN = [
  "Give thanks for one thing today.",
  "Who needs your prayer right now?",
  "Where did you see grace this week?",
  "Name something you want to release.",
  "Ask for strength in one hard place.",
  "Pray for someone who is far away.",
  "Thank God for a prayer already answered.",
  "What are you afraid of today?",
  "Who can you forgive this week?",
  "Ask for wisdom in a decision.",
  "Pray for your family by name.",
  "Thank God for His faithfulness.",
  "What burdens do you carry?",
  "Pray for the leaders of your nation.",
  "Ask for a fresh start.",
  "Who needs encouragement today?",
  "Thank God for provision.",
  "Pray for the sick and hurting.",
  "Ask for boldness to share faith.",
  "What are you grateful for tonight?",
  "Pray for your church.",
  "Ask for patience in a trial.",
  "Thank God for His Word.",
  "Pray for children and youth.",
  "Ask for peace in your home.",
  "Who can you serve this week?",
  "Thank God for salvation.",
  "Pray for those who persecute you.",
  "Ask for joy in the morning.",
  "Pray for missionaries.",
];
const PROMPTS_SW = [
  "Shukuru kwa jambo moja leo.",
  "Nani anahitaji maombi yako sasa?",
  "Umeona neema wapi wiki hii?",
  "Taja kitu unachotaka kuachilia.",
  "Omba nguvu katika eneo moja gumu.",
  "Omba kwa mtu aliye mbali.",
  "Mshukuru Mungu kwa ombi lililojibiwa.",
  "Unaogopa nini leo?",
  "Ni nani unayeweza kumsamehe wiki hii?",
  "Omba hekima katika uamuzi.",
  "Omba kwa familia yako kwa majina.",
  "Mshukuru Mungu kwa uaminifu wake.",
  "Mizigo gani unayobeba?",
  "Omba kwa viongozi wa nchi yako.",
  "Omba mwanzo mpya.",
  "Nani anahitaji kutiwa moyo leo?",
  "Mshukuru Mungu kwa mahitaji yako.",
  "Omba kwa wagonjwa na waliojeruhiwa.",
  "Omba ujasiri wa kushuhudia imani.",
  "Unachoshukuru usiku wa leo ni nini?",
  "Omba kwa kanisa lako.",
  "Omba uvumilivu katika jaribu.",
  "Mshukuru Mungu kwa Neno lake.",
  "Omba kwa watoto na vijana.",
  "Omba amani katika nyumba yako.",
  "Ni nani unayeweza kumhudumia wiki hii?",
  "Mshukuru Mungu kwa wokovu.",
  "Omba kwa wanaokutesa.",
  "Omba furaha asubuhi.",
  "Omba kwa wamisionari.",
];

const promptForToday = (lang: Lang) => {
  const d = new Date();
  const list = lang === "sw" ? PROMPTS_SW : PROMPTS_EN;
  return list[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000) % list.length];
};

const relative = (at: number, lang: Lang) => {
  const days = Math.floor(
    (Date.UTC(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
    ) -
      Date.UTC(
        new Date(at).getFullYear(),
        new Date(at).getMonth(),
        new Date(at).getDate(),
      )) /
      86_400_000,
  );
  if (days === 0) return t(lang, "prayer.todayWord");
  if (days === 1) return t(lang, "prayer.yesterday");
  return t(lang, "prayer.daysAgo", { n: days });
};

export function Prayer({ store, update, onClose }: Props) {
  const lang = (store.settings.language ?? "en") as Lang;
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceErr, setVoiceErr] = useState<string | null>(null);
  const rec = useRecorder();
  const prompt = promptForToday(lang);

  const toggleMic = async () => {
    setVoiceErr(null);
    if (rec.recording) {
      const blob = await rec.stop();
      setListening(false);
      if (!blob) return;
      try {
        const spoken = await transcribeAudio(blob);
        setText((prev) => (prev ? prev + " " + spoken : spoken));
      } catch (e) {
        setVoiceErr(e instanceof Error ? e.message : "Transcription failed.");
      }
    } else {
      const ok = await rec.start();
      if (ok) setListening(true);
    }
  };
  const prayers = [...store.prayers].sort((a, b) => b.at - a.at);
  const save = () => {
    const value = text.trim();
    if (!value) return;
    update((s) => ({
      ...s,
      prayers: [
        { id: uid(), text: value, prompt, at: Date.now(), answered: false },
        ...s.prayers,
      ],
    }));
    setText("");
  };

  return (
    <>
      <div className="grabber" />
      <div className="navrow" style={{ paddingTop: 10 }}>
        <button className="back" onClick={onClose}>
          {t(lang, "prayer.cancel")}
        </button>
        <span className="caption">{t(lang, "prayer.title")}</span>
        <span className="pill">
          <Icon name="check" size={13} color="var(--primary)" />
          {store.streak.count} {t(lang, "prayer.dayStreak")}
        </span>
      </div>

      <div className="scroll">
        <h1 className="h2" style={{ margin: "0 0 4px" }}>
          {t(lang, "prayer.today")}
        </h1>
        <p className="small" style={{ marginTop: 0 }}>
          {t(lang, "prayer.journalSub")}
        </p>
        <hr className="rule" style={{ margin: "14px 0 16px" }} />

        <div className="verse-block">
          <span className="caption">{t(lang, "prayer.prompt")}</span>
          <p className="h3" style={{ fontSize: 19 }}>
            {prompt}
          </p>
        </div>

        <p className="caption section-label">{t(lang, "prayer.yourPrayer")}</p>
        {aiEnabled && (
          <button
            className="btn ghost"
            style={{ marginBottom: 8, height: 36, fontSize: 13 }}
            onClick={toggleMic}
            aria-label="Speak prayer"
          >
            <Icon name="speaker" size={16} />
            {rec.recording ? "Listening… tap to stop" : "Speak your prayer"}
          </button>
        )}
        {voiceErr && (
          <p className="small" style={{ color: "#e08b7a", margin: "0 0 8px" }}>
            {voiceErr}
          </p>
        )}
        <textarea
          className="textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(lang, "prayer.placeholder")}
          aria-label={t(lang, "prayer.yourPrayer")}
        />
        <button
          className="btn"
          style={{ marginTop: 10 }}
          onClick={save}
          disabled={!text.trim()}
        >
          <Icon name="check" size={18} strokeWidth={2.2} />
          {t(lang, "prayer.save")}
        </button>

        <p className="caption section-label">{t(lang, "prayer.saved", { n: prayers.length })}</p>
        <div className="group" style={{ padding: "0 16px" }}>
          {prayers.length === 0 && (
            <p className="empty" style={{ padding: "18px 0" }}>
              {t(lang, "prayer.nothingSaved")}
            </p>
          )}
          <AnimatePresence initial={false}>
            {prayers.map((p) => (
              <motion.div
                key={p.id}
                className="prayer-item"
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <q style={{ textDecoration: p.answered ? "line-through" : "none", opacity: p.answered ? 0.6 : 1 }}>
                    {p.text}
                  </q>
                  <span className="row-between" style={{ gap: 2 }}>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() =>
                        update((s) => ({
                          ...s,
                          prayers: s.prayers.map((x) =>
                            x.id === p.id ? { ...x, answered: !x.answered } : x,
                          ),
                        }))
                      }
                      aria-label={p.answered ? t(lang, "prayer.markUnanswered") : t(lang, "prayer.markAnswered")}
                    >
                      <Icon
                        name="check"
                        size={17}
                        color={p.answered ? "var(--accent)" : "var(--muted)"}
                      />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() =>
                        update((s) => ({
                          ...s,
                          prayers: s.prayers.filter((x) => x.id !== p.id),
                        }))
                      }
                      aria-label={t(lang, "prayer.delete")}
                    >
                      <Icon name="trash" size={16} color="var(--muted)" />
                    </button>
                  </span>
                </div>
                <span className="small" style={{ fontSize: 12 }}>
                  {relative(p.at, lang)}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
