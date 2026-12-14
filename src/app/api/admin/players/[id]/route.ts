// PATCH /api/admin/players/[id] { name?, giftUrl?, regenerateCode?, peaDone? } → { player }; DELETE → {}.
import { db } from "@/lib/db";
import { bad, checkGiftUrl, checkName, isUnique, loadPlayers } from "@/lib/admin";
import { newCode, readJson, requireAdmin } from "@/lib/session";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/players/[id]">) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return bad("Bad id");
  const body = await readJson(req);
  const sql = db();
  if (!(await sql`select 1 from players where id = ${id}`).length) return bad("No such player", 404);
  if (body.name !== undefined) {
    const n = checkName(body.name);
    if ("error" in n) return bad(n.error);
    try {
      await sql`update players set name = ${n.name} where id = ${id}`;
    } catch (e) {
      if (isUnique(e)) return bad("That name is taken", 409);
      throw e;
    }
  }
  if (body.giftUrl !== undefined) {
    const g = checkGiftUrl(body.giftUrl);
    if ("error" in g) return bad(g.error);
    await sql`update players set gift_url = ${g.url} where id = ${id}`;
  }
  if (typeof body.peaDone === "boolean") { // lock/unlock Snack Thief for them
    if (body.peaDone) await sql`update players set pea_done_at = coalesce(pea_done_at, now()) where id = ${id}`;
    else await sql`update players set pea_done_at = null where id = ${id}`;
  }
  if (body.regenerateCode === true) {
    for (let tries = 0; ; tries++) {
      try {
        await sql`update players set code = ${newCode()} where id = ${id}`;
        break;
      } catch (e) {
        if (!isUnique(e) || tries >= 4) throw e;
      }
    }
  }
  return Response.json({ player: (await loadPlayers(id))[0] });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/players/[id]">) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return bad("Bad id");
  if (id === admin.id) return bad("You can't delete yourself");
  const sql = db();
  const rows = await sql`select is_admin from players where id = ${id}`;
  if (!rows.length) return bad("No such player", 404);
  if (rows[0].is_admin) {
    const [{ n }] = await sql`select count(*)::int as n from players where is_admin`;
    if (n <= 1) return bad("Can't delete the last admin");
  }
  await sql`delete from players where id = ${id}`;
  return Response.json({});
}
