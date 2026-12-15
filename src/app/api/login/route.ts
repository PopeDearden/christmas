// POST /api/login { code } → { name, isAdmin, peaDone } and sets the session cookie | 401.
import { db } from "@/lib/db";
import { normalizeCode, readJson, setSession } from "@/lib/session";

export async function POST(req: Request) {
  const code = normalizeCode((await readJson(req)).code);
  const rows = code ? await db()`select id, name, is_admin, pea_done_at,
    exists(select 1 from times t where t.player_id = players.id and t.level = 5) as level5_done
    from players where code = ${code}` : [];
  if (!rows.length) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return Response.json({ error: "Unknown code" }, { status: 401 });
  }
  await setSession(rows[0].id);
  return Response.json({ name: rows[0].name, isAdmin: rows[0].is_admin, peaDone: rows[0].pea_done_at !== null, level5Done: rows[0].level5_done });
}
