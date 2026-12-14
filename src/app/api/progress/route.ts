// POST /api/progress { peaDone: true } → { peaDone } : marks Pea Hunt finished, which unlocks Snack Thief.
import { db } from "@/lib/db";
import { getPlayer, readJson, unauthorized } from "@/lib/session";

export async function POST(req: Request) {
  const p = await getPlayer();
  if (!p) return unauthorized();
  if ((await readJson(req)).peaDone === true) {
    await db()`update players set pea_done_at = coalesce(pea_done_at, now()) where id = ${p.id}`;
  }
  return Response.json({ peaDone: true });
}
