// Snack Thief mode: the family is awake and guarding the Christmas snacks.
// Each family member walks a patrol loop on their own floor. If they spot the
// dog they shout "!" and give chase (a bit slower than her, so she can get away),
// and if they touch her she's caught. A bark startles anyone close by.
import type { CharacterPalette, Direction } from "./art/types";
import { drawWithHead, findPath } from "./ending";
import { drawSpeechBubble } from "./garit";
import { MOM_PALETTE, NICK_PALETTE } from "./family";
import { DAD_PALETTE } from "./dad";
import { BUBBA_PALETTE } from "./bubba";
import { GARIT_PALETTE } from "./garit";
import { HOUSE_DEPTH, HOUSE_WIDTH } from "./houseMap";
import { UP_DEPTH, UP_WIDTH } from "./upstairs";
import { BASE_DEPTH, BASE_WIDTH } from "./basement";
import { YARD_DEPTH, YARD_WIDTH } from "./yard";

/** Every knob in one place, for tweaking after playtesting. Distances in feet, times in ms. */
export const GUARD_TUNING = {
  patrolSpeed: 5, // ft/s
  chaseSpeed: 10.5, // ft/s (Tess runs ~12.6: still escapable, but only just)
  returnSpeed: 5.5, // ft/s
  pauseMs: 700, // stop at each patrol waypoint and look around
  lookEveryMs: 330, // how often they turn to a new direction while looking around
  sightRange: 10,
  sightConeDeg: 120, // full cone width
  noticeRadius: 3, // she's noticed this close in any direction
  alertMs: 250, // "!" before the chase starts
  repathMs: 200, // chase re-pathing interval
  loseInterestMs: 4000, // give up after this long without seeing her
  catchRadius: 1.1,
  catchMaxZ: 0.6, // jumping higher than this dodges the grab
  barkRadius: 5,
  stunMs: 1000,
  barkCooldownMs: 5000,
  confusedMs: 1200, // how long "?" shows when they head back to their route
  stepsPerFoot: 1.3, // walk animation rate
};

export type LevelId = "main" | "upstairs" | "basement" | "yard";
export type Guard = {
  name: string; level: LevelId; x: number; y: number; dir: Direction;
  state: "patrol" | "alert" | "chase" | "stunned" | "return";
};
export type GuardWorld = {
  level: LevelId;
  px: number; py: number; pz: number;
  blockedOn: (level: LevelId, x: number, y: number) => boolean;
  now: number;
};

type Pt = { x: number; y: number };
type GuardState = Guard & {
  pal: CharacterPalette; head: string; route: Pt[];
  wp: number; // index of the route waypoint being walked to
  path: Pt[];
  walk: number;
  pauseUntil: number; nextLook: number;
  alertUntil: number; stunUntil: number; confusedUntil: number;
  lastSeen: number; repathAt: number; target: Pt;
};

const SIZES: Record<LevelId, [number, number]> = {
  main: [HOUSE_WIDTH, HOUSE_DEPTH], upstairs: [UP_WIDTH, UP_DEPTH],
  basement: [BASE_WIDTH, BASE_DEPTH], yard: [YARD_WIDTH, YARD_DEPTH],
};

/** Patrol loops, all on open floor (checked against each level's solids). */
const ROSTER: [string, LevelId, CharacterPalette, string, Pt[]][] = [
  // Kitchen → living room → sectional → back by the kitchen counter
  ["Mom", "main", MOM_PALETTE, "/portraits/mom-head.png",
    [{ x: 34, y: 12 }, { x: 20, y: 13 }, { x: 8, y: 11.5 }, { x: 20, y: 2.5 }, { x: 35, y: 3 }]],
  // Hall by the stairs → entry → through the garage door → around the garage
  ["Bubba", "main", BUBBA_PALETTE, "/portraits/bubba-head.png",
    [{ x: 44, y: 21 }, { x: 34, y: 20.5 }, { x: 26.5, y: 27 }, { x: 10, y: 40 }, { x: 27, y: 40 }]],
  // Upstairs hallway end to end, the loft, and the front bedroom
  ["Nic", "upstairs", NICK_PALETTE, "/portraits/nick-head.png",
    [{ x: 12, y: 18.5 }, { x: 40, y: 18.5 }, { x: 60, y: 18.5 }, { x: 58, y: 27 }, { x: 25, y: 27 }]],
  // Basement rec room ↔ the gym
  ["Garit", "basement", GARIT_PALETTE, "/portraits/garit-head.png",
    [{ x: 24, y: 8 }, { x: 50, y: 8 }, { x: 55, y: 20 }, { x: 66, y: 29 }, { x: 30, y: 13 }]],
  // Laps of the back lawn
  ["Dad", "yard", DAD_PALETTE, "/portraits/dad-head.png",
    [{ x: 50, y: 20 }, { x: 80, y: 15 }, { x: 90, y: 35 }, { x: 60, y: 35 }]],
];

let lastBark = -Infinity;

export function makeGuards(): Guard[] {
  const out: GuardState[] = ROSTER.map(([name, level, pal, head, route]) => ({
    name, level, pal, head, route,
    x: route[0].x, y: route[0].y, dir: "down", state: "patrol",
    wp: 0, path: [], walk: 0, pauseUntil: 0, nextLook: 0,
    alertUntil: 0, stunUntil: 0, confusedUntil: 0, lastSeen: 0, repathAt: 0, target: route[0],
  }));
  resetGuards(out);
  return out;
}

export function resetGuards(guards: Guard[]): void {
  lastBark = -Infinity;
  for (const g of guards as GuardState[]) {
    Object.assign(g, {
      x: g.route[0].x, y: g.route[0].y, dir: "down", state: "patrol",
      wp: 0, path: [], walk: 0, pauseUntil: 0, nextLook: 0,
      alertUntil: 0, stunUntil: 0, confusedUntil: 0, lastSeen: 0, repathAt: 0,
    });
  }
}

const dirTo = (dx: number, dy: number): Direction =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
const FACING: Record<Direction, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const LOOK_ORDER: Direction[] = ["down", "left", "up", "right"];

function canSee(g: GuardState, w: GuardWorld): boolean {
  if (w.level !== g.level) return false;
  const dx = w.px - g.x, dy = w.py - g.y, d = Math.hypot(dx, dy);
  if (d < GUARD_TUNING.noticeRadius) return true;
  if (d > GUARD_TUNING.sightRange) return false;
  const f = FACING[g.dir];
  if ((dx * f.x + dy * f.y) / d < Math.cos((GUARD_TUNING.sightConeDeg / 2) * Math.PI / 180)) return false;
  // Line of sight: step along the ray; anything solid in between hides her.
  const steps = Math.ceil(d / 0.4);
  for (let i = 1; i < steps; i++) {
    if (w.blockedOn(g.level, g.x + (dx * i) / steps, g.y + (dy * i) / steps)) return false;
  }
  return true;
}

function pathTo(g: GuardState, t: Pt, w: GuardWorld) {
  const [W, H] = SIZES[g.level];
  g.path = findPath(g.x, g.y, t.x, t.y, W, H, (x, y) => w.blockedOn(g.level, x, y));
}

/** Walk along g.path at `speed`; returns true once the path is used up. */
function walkPath(g: GuardState, speed: number, dt: number, w: GuardWorld): boolean {
  let budget = speed * dt;
  while (budget > 0 && g.path.length) {
    const p = g.path[0], dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { g.path.shift(); continue; }
    const s = Math.min(budget, d), mx = (dx / d) * s, my = (dy / d) * s;
    g.dir = dirTo(dx, dy);
    // Slide along anything in the way (e.g. chasing her toward furniture she's standing on).
    const bx = !w.blockedOn(g.level, g.x + mx, g.y), by = !w.blockedOn(g.level, g.x, g.y + my);
    if (bx) g.x += mx;
    if (by) g.y += my;
    g.walk += (bx || by ? s : 0) * GUARD_TUNING.stepsPerFoot;
    if (!bx && !by) { g.path = []; break; } // wedged: give up on this path
    budget -= s;
    if (s >= d) g.path.shift();
  }
  return g.path.length === 0;
}

function headBack(g: GuardState, w: GuardWorld) {
  g.state = "return";
  g.confusedUntil = w.now + GUARD_TUNING.confusedMs;
  g.pauseUntil = 0;
  pathTo(g, g.route[g.wp], w);
}

/** Reached a patrol waypoint: stop and look around, then head for the next one. */
function arrive(g: GuardState, now: number) {
  g.pauseUntil = now + GUARD_TUNING.pauseMs;
  g.nextLook = now;
  g.walk = 0;
  g.wp = (g.wp + 1) % g.route.length;
}

export function updateGuards(guards: Guard[], dt: number, w: GuardWorld): Guard | null {
  const T = GUARD_TUNING;
  let caught: Guard | null = null;
  for (const g of guards as GuardState[]) {
    if (g.state === "stunned") {
      if (w.now >= g.stunUntil) headBack(g, w);
      else continue;
    }
    const sees = canSee(g, w);
    if (sees) { g.lastSeen = w.now; g.target = { x: w.px, y: w.py }; }
    if ((g.state === "patrol" || g.state === "return") && sees) {
      g.state = "alert";
      g.alertUntil = w.now + T.alertMs;
      g.walk = 0;
    }
    switch (g.state) {
      case "alert":
        if (w.level === g.level) g.dir = dirTo(w.px - g.x, w.py - g.y);
        if (w.now >= g.alertUntil) { g.state = "chase"; g.repathAt = 0; }
        break;
      case "chase":
        if (w.now - g.lastSeen > T.loseInterestMs) { headBack(g, w); break; }
        if (w.now >= g.repathAt) { pathTo(g, g.target, w); g.repathAt = w.now + T.repathMs; }
        walkPath(g, T.chaseSpeed, dt, w);
        if (!caught && w.level === g.level && w.pz < T.catchMaxZ &&
          Math.hypot(w.px - g.x, w.py - g.y) < T.catchRadius) caught = g;
        break;
      case "return":
        if (walkPath(g, T.returnSpeed, dt, w)) { g.state = "patrol"; arrive(g, w.now); }
        break;
      case "patrol":
        if (w.now < g.pauseUntil) {
          g.walk = 0;
          if (w.now >= g.nextLook) {
            g.dir = LOOK_ORDER[(LOOK_ORDER.indexOf(g.dir) + 1) % 4];
            g.nextLook = w.now + T.lookEveryMs;
          }
          break;
        }
        if (!g.path.length) pathTo(g, g.route[g.wp], w);
        if (walkPath(g, T.patrolSpeed, dt, w)) arrive(g, w.now);
        break;
    }
  }
  return caught;
}

export function startleGuards(guards: Guard[], w: GuardWorld): boolean {
  if (w.now - lastBark < GUARD_TUNING.barkCooldownMs) return false;
  let any = false;
  for (const g of guards as GuardState[]) {
    if (g.level !== w.level || g.state === "stunned") continue;
    if (Math.hypot(w.px - g.x, w.py - g.y) > GUARD_TUNING.barkRadius) continue;
    g.state = "stunned";
    g.stunUntil = w.now + GUARD_TUNING.stunMs;
    g.walk = 0;
    g.path = [];
    any = true;
  }
  if (any) lastBark = w.now;
  return any;
}

export function guardDrawItems(
  guards: Guard[], level: LevelId, P: number, now: number,
): { depth: number; draw: (ctx: CanvasRenderingContext2D) => void }[] {
  return (guards as GuardState[]).filter((g) => g.level === level).map((g) => ({
    depth: g.y,
    draw: (ctx: CanvasRenderingContext2D) => {
      const x = g.x * P, y = g.y * P;
      // Stunned: a little startled hop.
      const hop = g.state === "stunned" && now < g.stunUntil - GUARD_TUNING.stunMs + 250 ? 2 : 0;
      drawWithHead(ctx, x, y - hop, g.pal, g.head, g.dir, g.walk);
      const text = g.state === "alert" ? "!" : g.state === "stunned" ? "?!"
        : g.state === "return" && now < g.confusedUntil ? "?" : "";
      if (text) drawSpeechBubble(ctx, x, y - hop - 36, text);
    },
  }));
}
