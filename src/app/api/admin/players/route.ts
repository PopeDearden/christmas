// GET /api/admin/players → { players }; POST { name, giftUrl? } → { player } with a fresh code.
import { db } from "@/lib/db";
import { bad, checkGiftUrl, checkName, isUnique, loadPlayers } from "@/lib/admin";
import { newCode, readJson, requireAdmin } from "@/lib/session";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  return Response.json({ players: await loadPlayers() });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const body = await readJson(req);
  const n = checkName(body.name);
  if ("error" in n) return bad(n.error);
  const g = checkGiftUrl(body.giftUrl);
  if ("error" in g) return bad(g.error);
  for (let tries = 0; tries < 5; tries++) {
    try {
      const [{ id }] = await db()`insert into players (name, code, gift_url) values (${n.name}, ${newCode()}, ${g.url}) returning id`;
      return Response.json({ player: (await loadPlayers(id))[0] });
    } catch (e) {
      if (!isUnique(e)) throw e;
      if (String((e as { constraint?: string }).constraint ?? "").includes("name")) return bad("That name is taken", 409);
    }
  }
  return bad("Couldn't make a unique code", 500);
}
