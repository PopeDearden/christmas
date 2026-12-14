// DELETE /api/admin/times?playerId=&level= → {} (clears a player's times; all levels if no level).
import { db } from "@/lib/db";
import { bad } from "@/lib/admin";
import { isLevel, requireAdmin } from "@/lib/session";

export async function DELETE(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const q = new URL(req.url).searchParams;
  const playerId = Number(q.get("playerId"));
  if (!q.get("playerId") || !Number.isInteger(playerId)) return bad("playerId required");
  const sql = db();
  if (q.get("level")) {
    const level = Number(q.get("level"));
    if (!isLevel(level)) return bad("level must be 1–5");
    await sql`delete from times where player_id = ${playerId} and level = ${level}`;
  } else {
    await sql`delete from times where player_id = ${playerId}`;
  }
  return Response.json({});
}
