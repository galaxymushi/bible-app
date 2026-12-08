export const APP_VERSION = "1.1.0";

const RELEASES_URL = "https://api.github.com/repos/galaxymushi/bible-app/releases/latest";

export type UpdateInfo = {
  available: boolean;
  latest: string;
  url: string;
  notes: string;
};

export async function checkForUpdate(): Promise<UpdateInfo> {
  const fallback: UpdateInfo = {
    available: false,
    latest: APP_VERSION,
    url: "https://github.com/galaxymushi/bible-app/releases/latest",
    notes: "",
  };
  try {
    const res = await fetch(RELEASES_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const latest = String(data.tag_name ?? "").replace(/^v/, "");
    const url =
      data.html_url ||
      "https://github.com/galaxymushi/bible-app/releases/latest";
    const notes = String(data.body ?? "").slice(0, 400);
    const available = isNewer(latest, APP_VERSION);
    return { available, latest, url, notes };
  } catch {
    return fallback;
  }
}

function isNewer(remote: string, local: string): boolean {
  const a = remote.split(".").map((n) => Number(n) || 0);
  const b = local.split(".").map((n) => Number(n) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}
