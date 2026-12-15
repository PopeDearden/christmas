// Database schema for logins, gift cards and Snack Thief times. Safe to re-run.
// Run: npm run db:migrate
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
await sql`create table if not exists players (
  id serial primary key,
  name text not null unique,
  code text not null unique check (code ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  created_at timestamptz not null default now()
)`;
await sql`alter table players add column if not exists gift_url text`;
await sql`alter table players add column if not exists is_admin boolean not null default false`;
await sql`alter table players add column if not exists pea_done_at timestamptz`; // finished Pea Hunt: unlocks Snack Thief
await sql`update players set is_admin = true where name = 'Taylor'`; // Taylor manages codes and gift cards
await sql`create table if not exists times (
  id serial primary key,
  player_id integer not null references players(id) on delete cascade,
  level integer not null check (level between 1 and 6),
  ms integer not null check (ms > 0),
  created_at timestamptz not null default now()
)`;
await sql`create index if not exists times_level_ms on times (level, ms)`;
// level 6 ("Lights Out") is the secret level unlocked by beating level 5
await sql`alter table times drop constraint if exists times_level_check`;
await sql`alter table times add constraint times_level_check check (level between 1 and 6)`;
console.table(await sql`select id, name, code, gift_url, is_admin from players order by id`);
