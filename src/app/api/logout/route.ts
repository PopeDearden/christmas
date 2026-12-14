// POST /api/logout → {} and clears the session cookie.
import { clearSession } from "@/lib/session";

export async function POST() {
  await clearSession();
  return Response.json({});
}
