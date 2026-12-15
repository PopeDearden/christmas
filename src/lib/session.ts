// Signed session cookie (dc_session = "<playerId>.<hmac>") plus helpers shared by the API routes.
// Server-side only.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "dc_session";
const MAX_AGE = 60 * 24 * 60 * 60; // 60 days, seconds

export type Player = { id: number; name: string; isAdmin: boolean; giftUrl: string | null; peaDone: boolean; level5Done: boolean };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

const hmac = (id: number) => createHmac("sha256", secret()).update(String(id)).digest("hex");

export const signSession = (id: number) => `${id}.${hmac(id)}`;

export function verifySession(value: string | undefined): number | null {
  const m = value?.match(/^(\d+)\.([0-9a-f]{64})$/);
  if (!m) return null;
  const id = Number(m[1]);
  const a = Buffer.from(m[2], "hex"), b = Buffer.from(hmac(id), "hex");
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

export async function setSession(id: number) {
  (await cookies()).set(SESSION_COOKIE, signSession(id), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: MAX_AGE, path: "/",
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The logged-in player, or null. */
export async function getPlayer(): Promise<Player | null> {
  const id = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (id === null) return null;
  const rows = await db()`select id, name, is_admin, gift_url, pea_done_at,
    exists(select 1 from times t where t.player_id = players.id and t.level = 5) as level5_done
    from players where id = ${id}`;
  if (!rows.length) return null;
  const r = rows[0];
  return { id: r.id, name: r.name, isAdmin: r.is_admin, giftUrl: r.gift_url, peaDone: r.pea_done_at !== null, level5Done: r.level5_done };
}

/** For admin routes: returns the admin player, or an error Response (401/403). */
export async function requireAdmin(): Promise<Player | Response> {
  const p = await getPlayer();
  if (!p) return Response.json({ error: "Not logged in" }, { status: 401 });
  if (!p.isAdmin) return Response.json({ error: "Admins only" }, { status: 403 });
  return p;
}

export const unauthorized = () => Response.json({ error: "Not logged in" }, { status: 401 });

// Same alphabet as scripts/seed-players.mjs (no 0/O/1/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newCode() {
  const pick = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${pick()}-${pick()}`;
}

/** Normalizes user input like " k7qm3xpa " to "K7QM-3XPA"; null if it can't be a code. */
export function normalizeCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const c = input.trim().toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z0-9]{8}$/.test(c) ? `${c.slice(0, 4)}-${c.slice(4)}` : null;
}

/** Top 5 players for a level, each by their best time. */
export async function topTimes(level: number) {
  const rows = await db()`
    select p.name, min(t.ms)::int as ms from times t join players p on p.id = t.player_id
    where t.level = ${level} group by p.id, p.name order by ms asc, p.name asc limit 5`;
  return rows.map((r) => ({ name: r.name as string, ms: r.ms as number }));
}

export const isLevel = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 6;

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" && !Array.isArray(b) ? b : {};
  } catch {
    return {};
  }
}
