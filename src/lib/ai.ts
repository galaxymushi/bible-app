const KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
export const aiEnabled = Boolean(KEY);
export type Turn = { role: "user" | "model"; text: string };
const SYSTEM = `You are a warm, plain-spoken Bible companion inside a quiet reading app. The reader is in the King James Version.
Rules: answer in at most 110 words. Reply in the language the reader used (English or Swahili). Be reverent, practical and calm. Stay close to the passage supplied. Never invent verse text or verse numbers. Do not predict dates or events. If something is genuinely uncertain, say so in one short sentence. No lists longer than four items.`;
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const TTS_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODEL}:generateContent`;
export const ttsEnabled = Boolean(KEY);
export async function synthesizeSpeech({ text, voice, style, language = "en", signal }: { text: string; voice: string; style: string; language?: "en" | "sw"; signal?: AbortSignal }): Promise<Blob> {
  if (!KEY) throw new Error("This build has no AI key configured.");
  const res = await fetch(`${TTS_ENDPOINT}?key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal, body: JSON.stringify({ systemInstruction: { parts: [{ text: `${style}\n\nSpeak only the Scripture text supplied by the user, in ${language === "sw" ? "Swahili (Kiswahili)" : "English"}. Do not read these instructions, labels, or quotes aloud.` }] }, contents: [{ role: "user", parts: [{ text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
  if (!res.ok) throw new Error(`Studio voice failed (${res.status}).`);
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((p: any) => p?.inlineData?.data)?.inlineData;
  if (!inline?.data) throw new Error("The studio voice returned no audio.");
  const bin = atob(inline.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const mime = inline.mimeType ?? "audio/wav";
  return new Blob([bytes], { type: mime.split(";")[0].trim() });
}
export async function askChat({ question, reference, passage, history = [], signal }: { question: string; reference: string; passage: string; history?: Turn[]; signal?: AbortSignal }): Promise<string> {
  if (!KEY) throw new Error("This build has no AI key configured.");
  const contents = [{ role: "user", parts: [{ text: `Passage — ${reference} (KJV):\n"""${passage}"""` }] }, { role: "model", parts: [{ text: "I have the passage. What would you like to know?" }] }, ...history.filter((t) => t.text.trim()).map((t) => ({ role: t.role, parts: [{ text: t.text }] })), { role: "user", parts: [{ text: question }] }];
  const res = await fetch(`${ENDPOINT}?key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal, body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: 512 } }) });
  if (!res.ok) throw new Error(`The AI request failed (${res.status}).`);
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("").trim();
  if (!text) throw new Error("The AI sent an empty answer.");
  return text;
}
