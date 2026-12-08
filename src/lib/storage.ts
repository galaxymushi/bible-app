export type Settings = { fontSize: number; speed: number; voiceURI: string | null; voiceEngine: "studio" | "device"; voiceTone: "warm" | "deep" | "calm" | "bright"; autoAdvance: boolean; haptics: boolean; reminder: boolean; seenWelcome: boolean; language: "en" | "sw"; focusMode: boolean };
export type Store = { settings: Settings; prayers: any[]; highlights: any; bookmarks: any[]; progress: any; streak: { count: number; last: string }; focusCompleted: string };
const KEY = "bible.store.v2";
export const defaultStore: Store = { settings: { fontSize: 19, speed: 1, voiceURI: null, voiceEngine: "studio", voiceTone: "warm", autoAdvance: true, haptics: true, reminder: false, seenWelcome: false, language: "en", focusMode: false }, prayers: [], highlights: {}, bookmarks: [], progress: null, streak: { count: 0, last: "" }, focusCompleted: "" };
export function dayKey(date = new Date()) { const pad = (n: number) => String(n).padStart(2, "0"); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
export function useStore() {
  const [store, setStore] = useState<Store>(() => { try { const raw = localStorage.getItem(KEY); if (!raw) return defaultStore; const p = JSON.parse(raw); return { ...defaultStore, ...p, settings: { ...defaultStore.settings, ...(p.settings ?? {}) }, streak: { ...defaultStore.streak, ...(p.streak ?? {}) }, prayers: p.prayers ?? [], bookmarks: p.bookmarks ?? [], highlights: p.highlights ?? {}, focusCompleted: p.focusCompleted ?? "" }; } catch { return defaultStore; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} }, [store]);
  const update = useCallback((fn: (s: Store) => Store) => setStore((s) => fn(s)), []);
  return { store, setStore, update };
}
export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
