// Health check: GET /api/db-check → { ok, serverTime, players } when the database is reachable.
// Returns no secrets, so it's safe to leave on in production too.
import { db } from "@/lib/db";

export async function GET() {
  try {
    const sql = db();
    const [{ now }] = await sql`select now() as now`;
    const [{ exists }] = await sql`select to_regclass('public.players') is not null as exists`;
    const players = exists ? Number((await sql`select count(*)::int as n from players`)[0].n) : null;
    return Response.json({ ok: true, serverTime: now, players });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
