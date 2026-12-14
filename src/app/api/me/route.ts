// GET /api/me → { name, isAdmin, peaDone } | 401.
import { getPlayer, unauthorized } from "@/lib/session";

export async function GET() {
  const p = await getPlayer();
  return p ? Response.json({ name: p.name, isAdmin: p.isAdmin, peaDone: p.peaDone }) : unauthorized();
}
