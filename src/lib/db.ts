// Neon Postgres (connected through Vercel). DATABASE_URL comes from .env.local locally and from the
// Vercel project's environment in production. Server-side only: never import this from client code.
import { neon } from "@neondatabase/serverless";

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}
