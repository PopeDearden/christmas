// POST /api/times { level, ms } (logged in) → { best, top }; GET /api/times?level=N → { top }.
import { db } from "@/lib/db";
import { getPlayer, isLevel, readJson, topTimes, unauthorized } from "@/lib/session";

const MIN_MS = 20_000, MAX_MS = 3_600_000;

export async function POST(req: Request) {
  const p = await getPlayer();
  if (!p) return unauthorized();
  const { level, ms } = await readJson(req);
  if (!isLevel(level)) return Response.json({ error: "level must be 1–5" }, { status: 400 });
  if (!Number.isInteger(ms) || (ms as number) < MIN_MS || (ms as number) > MAX_MS)
    return Response.json({ error: "ms out of range" }, { status: 400 });
  const sql = db();
  await sql`insert into times (player_id, level, ms) values (${p.id}, ${level}, ${ms})`;
  const [{ best }] = await sql`select min(ms)::int as best from times where player_id = ${p.id} and level = ${level}`;
  return Response.json({ best, top: await topTimes(level) });
}

export async function GET(req: Request) {
  const level = Number(new URL(req.url).searchParams.get("level"));
  if (!isLevel(level)) return Response.json({ error: "level must be 1–5" }, { status: 400 });
  return Response.json({ top: await topTimes(level) });
}
