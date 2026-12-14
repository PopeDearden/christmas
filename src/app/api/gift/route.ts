// GET /api/gift → { url } (the logged-in player's gift link, or null) | 401.
import { getPlayer, unauthorized } from "@/lib/session";

export async function GET() {
  const p = await getPlayer();
  return p ? Response.json({ url: p.giftUrl }) : unauthorized();
}
