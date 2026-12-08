import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { synthesizeSpeech, ttsEnabled } from "./ai";
import type { VoiceEngine, VoiceTone } from "./storage";

export type Voice = {
  voiceURI: string;
  name: string;
  lang: string;
};

export type ToneId = VoiceTone;
export type Engine = VoiceEngine;

export type Tone = {
  id: ToneId;
  name: string;
  blurb: string;
  /** Gemini TTS prebuilt voice used for this tone. */
  voice: string;
  /** Pitch for the device speech engine, where there is no style control. */
  pitch: number;
  /** How the studio voice should deliver the passage. */
  style: string;
};

export const TONES: Tone[] = [
  {
    id: "warm",
    name: "Warm",
    blurb: "A friend reading beside you",
    voice: "Kore",
    pitch: 1,
    style:
      "Read the Scripture below warmly, like a close believing friend sitting beside the reader: soft, unhurried and deeply human. Let the pauses breathe.",
  },
  {
    id: "deep",
    name: "Deep",
    blurb: "Low, slow and reverent",
    voice: "Charon",
    pitch: 0.85,
    style:
      "Read the Scripture below in a low, grounded, reverent voice: slow and steady, with quiet weight on each phrase. Never rush.",
  },
  {
    id: "calm",
    name: "Calm",
    blurb: "Even and clear for long readings",
    voice: "Orus",
    pitch: 0.95,
    style:
      "Read the Scripture below calmly and clearly, at an even pace, with gentle assurance and no drama.",
  },
  {
    id: "bright",
    name: "Bright",
    blurb: "Open and friendly for mornings",
    voice: "Puck",
    pitch: 1.1,
    style:
      "Read the Scripture below with a bright, clear, friendly voice, lightly expressive, at an easy unhurried pace.",
  },
];

export const toneById = (id: ToneId): Tone =>
  TONES.find((tone) => tone.id === id) ?? TONES[0];

/** Short enough to hear a tone in a couple of seconds. */
export const SAMPLE_VERSE = "The Lord is my shepherd; I shall not want.";
export const SAMPLE_REF = "Psalm 23:1";

const isNative = Capacitor.isNativePlatform();

export const speechSupported = () =>
  isNative || (typeof window !== "undefined" && "speechSynthesis" in window);

export const studioAvailable = () => ttsEnabled;

const byLang = (list: Voice[], prefix: string) =>
  list.filter((v) => (v.lang || "").toLowerCase().startsWith(prefix));

function webVoices(prefix = "en"): Voice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices().map((v) => ({
    voiceURI: v.voiceURI,
    name: v.name,
    lang: v.lang,
  }));
  const filtered = byLang(all, prefix);
  return filtered.length ? filtered : all;
}

export function useVoices(lang: "en" | "sw" = "en") {
  const prefix = lang === "sw" ? "sw" : "en";
  const [voices, setVoices] = useState<Voice[]>(isNative ? [] : webVoices(prefix));

  useEffect(() => {
    if (isNative) {
      let alive = true;
      TextToSpeech.getSupportedVoices()
        .then(({ voices: list }) => {
          if (!alive) return;
          const all = list as Voice[];
          const filtered = byLang(all, prefix);
          setVoices(filtered.length ? filtered : all);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }
    if (!("speechSynthesis" in window)) return;
    const sync = () => setVoices(webVoices(prefix));
    sync();
    window.speechSynthesis.addEventListener("voiceschanged", sync);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", sync);
  }, [prefix]);

  return voices;
}

/* ------------------------------------------------------------------ *
 * Playback plumbing
 * ------------------------------------------------------------------ */

const cache = new Map<string, string>();
const CACHE_MAX = 30;
let player: HTMLAudioElement | null = null;
let controller: AbortController | null = null;
/** Bumped on every new utterance / stop so stale audio never leaks through. */
let session = 0;

const cacheKey = (tone: ToneId, text: string, language: "en" | "sw" = "en") =>
  `${tone}|${language}|${text}`;

async function studioUrl(
  text: string,
  tone: ToneId,
  language: "en" | "sw" = "en",
  signal?: AbortSignal,
) {
  const key = cacheKey(tone, text, language);
  const hit = cache.get(key);
  if (hit) return hit;

  const preset = toneById(tone);
  const blob = await synthesizeSpeech({
    text,
    voice: preset.voice,
    style: preset.style,
    language,
    signal,
  });
  const url = URL.createObjectURL(blob);

  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value as string | undefined;
    const stale = oldest ? cache.get(oldest) : undefined;
    if (oldest) cache.delete(oldest);
    if (stale) URL.revokeObjectURL(stale);
  }
  cache.set(key, url);
  return url;
}

/** Warms the next verse while the current one is still playing. */
export function prefetch(text: string, tone: ToneId, language: "en" | "sw" = "en") {
  if (!ttsEnabled || !text) return;
  const key = cacheKey(tone, text, language);
  if (cache.has(key)) return;
  void studioUrl(text, tone, language).catch(() => {});
}

export type SpeakOptions = {
  text: string;
  tone: ToneId;
  engine: Engine;
  speed: number;
  voiceURI: string | null;
  language?: "en" | "sw";
  /** Fired the moment audio is actually audible. */
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  /** Fired when the studio (AI) voice fails and we fall back to device voice. */
  onStudioError?: (err: string) => void;
};

async function playStudio(options: SpeakOptions, mine: number) {
  const ctrl = new AbortController();
  controller = ctrl;
  const language = options.language ?? "en";

  const fallBack = () => {
    if (mine !== session) return;
    player = null;
    speakDevice(options);
  };

  try {
    const url = await studioUrl(options.text, options.tone, language, ctrl.signal);
    if (mine !== session) return;

    const el = new Audio(url);
    el.playbackRate = options.speed;
    el.onended = () => {
      if (mine !== session) return;
      player = null;
      options.onEnd?.();
    };
    el.onerror = () => {
      options.onStudioError?.("Audio playback failed.");
      fallBack();
    };
    player = el;

    await el.play();
    if (mine !== session) {
      el.pause();
      return;
    }
    options.onStart?.();
  } catch (err) {
    // Offline, throttled, or autoplay blocked — keep reading with the device voice.
    const msg = err instanceof Error ? err.message : String(err);
    options.onStudioError?.(msg);
    fallBack();
  }
}

export function speak(options: SpeakOptions): boolean {
  if (!options.text) return false;
  stopSpeaking();

  if (options.engine === "studio" && ttsEnabled) {
    const mine = ++session;
    void playStudio(options, mine);
    return true;
  }

  return speakDevice(options);
}

function speakDevice({
  text,
  tone,
  speed,
  voiceURI,
  language = "en",
  onStart,
  onEnd,
  onError,
}: SpeakOptions): boolean {
  if (!speechSupported()) {
    onError?.();
    return false;
  }

  const pitch = toneById(tone).pitch;

  if (isNative) {
    // Android WebView has no speechSynthesis, so the native engine does the work.
    let lang = language === "sw" ? "sw-TZ" : "en-US";
    TextToSpeech.getSupportedVoices()
      .then(({ voices: list }) => {
        const found = (list as Voice[]).find((v) => v.voiceURI === voiceURI);
        if (found?.lang) lang = found.lang;
      })
      .catch(() => {})
      .finally(() => {
        TextToSpeech.stop().catch(() => {});
        onStart?.();
        TextToSpeech.speak({
          text,
          lang,
          rate: speed,
          pitch,
          volume: 1,
          category: "ambient",
        })
          .then(() => onEnd?.())
          .catch(() => onError?.());
      });
    return true;
  }

  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = speed;
  utterance.pitch = pitch;
  const prefix = language === "sw" ? "sw" : "en";
  const voices = webVoices(prefix);
  const voice =
    voices.find((v) => v.voiceURI === voiceURI) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    voices[0];
  if (voice) {
    utterance.lang = voice.lang;
  }
  if (voice) {
    utterance.voice =
      synth.getVoices().find((v) => v.voiceURI === voice.voiceURI) ?? null;
    utterance.lang = voice.lang;
  }
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.();
  // Chrome drops an utterance queued in the same tick as cancel().
  setTimeout(() => synth.speak(utterance), 60);
  return true;
}

export function stopSpeaking() {
  session++;
  controller?.abort();
  controller = null;

  if (player) {
    player.onended = null;
    player.onerror = null;
    player.pause();
    player = null;
  }

  if (isNative) {
    TextToSpeech.stop().catch(() => {});
    return;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
