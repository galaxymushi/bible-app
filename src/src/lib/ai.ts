// AI chat (Gemini) powers the "Ask" panel inside the reader.
const KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export const aiEnabled = Boolean(KEY);

/** Transcribe a recorded audio blob into text using Gemini. */
export async function transcribeAudio(
  audio: Blob,
  signal?: AbortSignal,
): Promise<string> {
  if (!KEY) throw new Error("This build has no AI key configured.");
  const buf = await audio.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin);
  const mime = audio.type || "audio/webm";
  const body = {
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType: mime, data: b64 } },
          { text: "Transcribe the speech in this audio. Return only the spoken words, nothing else. If the speech is Swahili, return Swahili; if English, return English." },
        ],
      },
    ],
    generationConfig: { temperature: 0, maxOutputTokens: 256 },
  };
  let res: Response | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      res = await fetch(`${ENDPOINT}?key=${KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify(body),
      });
    } catch {
      if (signal?.aborted) throw new Error("Cancelled.");
      res = null;
    }
    const transient = !res || RETRY_STATUS.includes(res.status);
    if (transient && attempt < ATTEMPTS - 1) {
      await sleep(600 * (attempt + 1), signal);
      continue;
    }
    break;
  }
  if (!res) throw new Error("No connection. The AI needs internet.");
  if (!res.ok) {
    if (res.status === 429) throw new Error("Too many requests. Wait a few seconds.");
    throw new Error(`Transcription failed (${res.status}).`);
  }
  const data = await res.json();
  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("No speech detected.");
  return text;
}

export type Turn = { role: "user" | "model"; text: string };

const SYSTEM = `You are a warm, plain-spoken Bible companion inside a quiet reading app. The reader is in the King James Version.
Rules: answer in at most 110 words. Reply in the language the reader used (English or Swahili). Be reverent, practical and calm. Stay close to the passage supplied. Never invent verse text or verse numbers. Do not predict dates or events. If something is genuinely uncertain, say so in one short sentence. No lists longer than four items.`;

const trim = (text: string, max = 6000) =>
  text.length <= max ? text : `${text.slice(0, max)}…`;

// Gemini answers 503 for a second or two when a model is busy, so we retry briefly.
const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(new Error("Cancelled."));
      },
      { once: true },
    );
  });

const RETRY_STATUS = [500, 502, 503, 504];
const ATTEMPTS = 3;

type AskArgs = {
  question: string;
  reference: string;
  passage: string;
  history?: Turn[];
  signal?: AbortSignal;
};

export async function askChat({
  question,
  reference,
  passage,
  history = [],
  signal,
}: AskArgs): Promise<string> {
  if (!KEY) throw new Error("This build has no AI key configured.");

  const contents = [
    {
      role: "user",
      parts: [{ text: `Passage — ${reference} (KJV):\n"""${trim(passage)}"""` }],
    },
    { role: "model", parts: [{ text: "I have the passage. What would you like to know?" }] },
    ...history
      .filter((turn) => turn.text.trim())
      .map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
    { role: "user", parts: [{ text: question }] },
  ];

  let res: Response | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      res = await fetch(`${ENDPOINT}?key=${KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 512 },
        }),
      });
    } catch {
      if (signal?.aborted) throw new Error("Cancelled.");
      res = null;
    }

    const transient = !res || RETRY_STATUS.includes(res.status);
    if (transient && attempt < ATTEMPTS - 1) {
      await sleep(600 * (attempt + 1), signal);
      continue;
    }
    break;
  }

  if (!res) {
    throw new Error("No connection. The AI needs internet — reading still works offline.");
  }

  if (!res.ok) {
    if (res.status === 429)
      throw new Error("Too many questions just now. Wait a few seconds and try again.");
    if (res.status === 400 || res.status === 401 || res.status === 403)
      throw new Error("The AI key was refused. Check the key or its API restrictions.");
    throw new Error(`The AI request failed (${res.status}). Try again.`);
  }

  const data = await res.json();
  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((part: { text?: string }) => part.text ?? "")
    .join("")
    .trim();

  if (!text) throw new Error("The AI sent an empty answer. Try asking differently.");
  return text;
}

/* ------------------------------------------------------------------ *
   * Studio voice — AI TTS.
 * Gives a real, human-sounding narrator instead of the phone's
 * robotic speech engine. Returns a playable audio Blob.
 * ------------------------------------------------------------------ */

const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const TTS_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODEL}:generateContent`;

export const ttsEnabled = Boolean(KEY);

const b64ToBytes = (b64: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

/** Some models answer raw 16-bit PCM — wrap it so the WebView can play it. */
function wavFromPcm(pcm: Uint8Array, rate: number) {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const tag = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i));
  };
  tag(0, "RIFF");
  view.setUint32(4, 36 + pcm.length, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, pcm.length, true);
  return new Blob([header, pcm], { type: "audio/wav" });
}

type SyntheticArgs = {
  text: string;
  voice: string;
  style: string;
  language?: "en" | "sw";
  signal?: AbortSignal;
};

export async function synthesizeSpeech({
  text,
  voice,
  style,
  language = "en",
  signal,
}: SyntheticArgs): Promise<Blob> {
  if (!KEY) throw new Error("This build has no AI key configured.");

  let res: Response | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      res = await fetch(`${TTS_ENDPOINT}?key=${KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `${style}\n\nSpeak only the Scripture text supplied by the user, in ${language === "sw" ? "Swahili (Kiswahili)" : "English"}. Do not read these instructions, labels, or quotes aloud.`,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text }],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
          },
        }),
      });
    } catch {
      if (signal?.aborted) throw new Error("Cancelled.");
      res = null;
    }

    const transient = !res || RETRY_STATUS.includes(res.status);
    if (transient && attempt < ATTEMPTS - 1) {
      await sleep(700 * (attempt + 1), signal);
      continue;
    }
    break;
  }

  if (!res) throw new Error("No connection for the studio voice.");
  if (!res.ok) throw new Error(`Studio voice failed (${res.status}).`);

  const data = await res.json();
  const parts: { inlineData?: { data?: string; mimeType?: string } }[] =
    data?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((p) => p?.inlineData?.data)?.inlineData;
  if (!inline?.data) throw new Error("The studio voice returned no audio.");

  const bytes = b64ToBytes(inline.data);
  const mime = inline.mimeType ?? "audio/wav";
  if (/wav|mpeg|mp3|ogg|aac|webm/i.test(mime)) {
    return new Blob([bytes], { type: mime.split(";")[0].trim() });
  }
  const rate = Number(/rate=(\d+)/i.exec(mime)?.[1] ?? 24_000);
  return wavFromPcm(bytes, rate);
}
