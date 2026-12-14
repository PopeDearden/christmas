// Creates the players table and one player per character, each with a login code like "K7QM-3XPA".
// Safe to re-run: existing players keep their codes; only missing ones are added.
// Run: node --env-file=.env.local scripts/seed-players.mjs
import { neon } from "@neondatabase/serverless";
import { randomInt } from "node:crypto";

// everyone who gets a login: the characters, plus Todd (a player, not in the game)
const NAMES = ["Mom", "Dad", "Bubba", "Garit", "Nic", "Taylor", "Michael", "Todd"];
// capital letters and digits, minus look-alikes (0/O, 1/I) so codes are easy to read and type
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const half = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const newCode = () => `${half()}-${half()}`;

const sql = neon(process.env.DATABASE_URL);
await sql`create table if not exists players (
  id serial primary key,
  name text not null unique,
  code text not null unique check (code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  created_at timestamptz not null default now()
)`;
for (const name of NAMES) {
  for (let tries = 0; tries < 5; tries++) {
    try {
      await sql`insert into players (name, code) values (${name}, ${newCode()}) on conflict (name) do nothing`;
      break;
    } catch (e) {
      if (!String(e).includes("players_code_key")) throw e; // a code collision: try another
    }
  }
}
const rows = await sql`select name, code from players order by id`;
console.table(rows);
