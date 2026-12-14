// Shared bits for the /api/admin routes. Server-side only.
import { db } from "@/lib/db";

export type AdminPlayer = {
  id: number; name: string; code: string; giftUrl: string | null; isAdmin: boolean; createdAt: string; peaDone: boolean;
  bestTimes: { level: number; ms: number }[];
};

export async function loadPlayers(id?: number): Promise<AdminPlayer[]> {
  const sql = db();
  const players = id === undefined
    ? await sql`select id, name, code, gift_url, is_admin, created_at, pea_done_at from players order by id`
    : await sql`select id, name, code, gift_url, is_admin, created_at, pea_done_at from players where id = ${id}`;
  const bests = await sql`select player_id, level, min(ms)::int as ms from times group by player_id, level order by level`;
  return players.map((p) => ({
    id: p.id, name: p.name, code: p.code, giftUrl: p.gift_url, isAdmin: p.is_admin, peaDone: p.pea_done_at !== null,
    createdAt: new Date(p.created_at).toISOString(),
    bestTimes: bests.filter((b) => b.player_id === p.id).map((b) => ({ level: b.level, ms: b.ms })),
  }));
}

/** Validates a name: returns the trimmed name or an error message. */
export function checkName(v: unknown): { name: string } | { error: string } {
  const name = typeof v === "string" ? v.trim() : "";
  return name.length >= 1 && name.length <= 40 ? { name } : { error: "name must be 1–40 characters" };
}

/** Validates a gift URL: "" / null → null, http(s) URL → string, else error. */
export function checkGiftUrl(v: unknown): { url: string | null } | { error: string } {
  if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) return { url: null };
  if (typeof v !== "string") return { error: "giftUrl must be a string" };
  try {
    const u = new URL(v.trim());
    if (u.protocol === "http:" || u.protocol === "https:") return { url: u.toString() };
  } catch {}
  return { error: "giftUrl must be an http(s) URL" };
}

export const bad = (error: string, status = 400) => Response.json({ error }, { status });

/** Postgres unique-violation (e.g. duplicate name). */
export const isUnique = (e: unknown) => (e as { code?: string })?.code === "23505";
