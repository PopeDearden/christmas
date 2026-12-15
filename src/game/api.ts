// Small client for the game's API (logins, level times, gift links).
// Every call resolves (never throws): network/DB trouble comes back as { status: 0 }.

export type Player = { name: string; isAdmin: boolean; peaDone: boolean; level5Done: boolean };
export type TopTime = { name: string; ms: number };
type Res<T> = { status: number; data: T | null };

async function call<T>(path: string, body?: unknown): Promise<Res<T>> {
  try {
    const r = await fetch(path, body === undefined ? { cache: "no-store" } : {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = (await r.json().catch(() => null)) as T | null;
    return { status: r.status, data: r.ok ? data : null };
  } catch {
    return { status: 0, data: null };
  }
}

export const getMe = () => call<Player>("/api/me");
export const login = (code: string) => call<Player>("/api/login", { code });
export const logout = () => call<object>("/api/logout", {});
export const saveTime = (level: number, ms: number) => call<{ best: number; top: TopTime[] }>("/api/times", { level, ms });
export const getTop = (level: number) => call<{ top: TopTime[] }>(`/api/times?level=${level}`);
export const getGift = () => call<{ url: string | null }>("/api/gift");
export const markPeaDone = () => call<{ peaDone: boolean }>("/api/progress", { peaDone: true });

// Playing without a login: remember the Pea Hunt unlock in this browser instead.
const LOCAL_PEA = "dc_peaDone";
export const localPeaDone = () => typeof localStorage !== "undefined" && localStorage.getItem(LOCAL_PEA) === "1";
export const setLocalPeaDone = () => { try { localStorage.setItem(LOCAL_PEA, "1"); } catch { /* private mode */ } };
// ...and the secret level 6 unlock (beat level 5) the same way
const LOCAL_L5 = "dc_level5Done";
export const localLevel5Done = () => typeof localStorage !== "undefined" && localStorage.getItem(LOCAL_L5) === "1";
export const setLocalLevel5Done = () => { try { localStorage.setItem(LOCAL_L5, "1"); } catch { /* private mode */ } };

/** 83400 → "1:23.4" */
export function formatTime(ms: number) {
  const t = Math.floor(Math.max(0, ms) / 100); // tenths
  const m = Math.floor(t / 600), s = Math.floor(t / 10) % 60;
  return `${m}:${String(s).padStart(2, "0")}.${t % 10}`;
}
