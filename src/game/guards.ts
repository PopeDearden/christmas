// Snack Thief mode: the family is awake and guarding the Christmas snacks.
// Each family member walks a patrol loop on their own floor. If they spot the
// dog they shout "!" and give chase (a bit slower than her, so she can get away),
// and if they touch her she's caught. A bark startles anyone close by.
import type { CharacterPalette, Direction } from "./art/types";
import { MICHAEL, TAYLOR, drawWithHead, findPath } from "./ending";
import { drawSasquatch } from "./art/sasquatch";
import { playMomFartSnack } from "./sound";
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
  repathMs: 300, // chase re-pathing interval
  loseInterestMs: 4000, // give up after this long without seeing her
  catchRadius: 1.15,
  catchMaxZ: 0.6, // jumping higher than this dodges the grab
  barkRadius: 5,
  stunMs: 1000,
  barkCooldownMs: 5000,
  confusedMs: 1200, // how long "?" shows when they head back to their route
  stepsPerFoot: 1.3, // walk animation rate
  arrivalClearRadius: 12, // on entering a floor, anyone this close to Tess is moved to the far end of their route
  grabOnFurniture: false, // level 3+: they reach up and grab her off the furniture
  perchCatchRadius: 3.2, // ...from this close (they stand on the floor beside it, so it has to reach across a seat)
  followStairs: false, // level 4+: chasers follow her up/down the stairs or through the door
  followDelayMs: 2200, // ...arriving this long after her
  sprintMs: 0, // level 5: a burst of speed right after spotting her
  sprintMult: 1.18,
  helpRadius: 20, // spotting her, they shout: anyone on the floor this close joins the chase
  searchMs: 2000, // looking around where she vanished before heading back
  perchGiveUpMs: 4000, // chasing her while she sits up on furniture: they give up after this long
  perchIgnoreMs: 3000, // ...and leave her be for this long before they can spot her again
  arrivalGraceMs: 1500, // ...and nobody can spot her for this long, so she has a chance to run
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
  view?: { x1: number; y1: number; x2: number; y2: number }; // what's on screen (feet): only guards you can see can spot you
};

type Pt = { x: number; y: number };
type GuardState = Guard & {
  pal: CharacterPalette | null; head: string; route: Pt[];
  slot: number; // index into ROSTER (and each level's ROUTES)
  wp: number; // index of the route waypoint being walked to
  path: Pt[];
  walk: number;
  pauseUntil: number; nextLook: number;
  alertUntil: number; stunUntil: number; confusedUntil: number;
  lastSeen: number; repathAt: number; target: Pt;
  home?: { level: LevelId }; // the floor they patrol (set when they follow her elsewhere)
  hiddenUntil?: number; // following her up the stairs: not here yet
  chaseStart?: number; // for the level-5 sprint
  searchSince?: number; // looking around where she was last seen
  perchSince?: number; // when she hopped up out of reach mid-chase
  ignoreUntil?: number; // gave up on her up there: won't re-spot her until then
  moveCheck?: { x: number; y: number; at: number; tries: number }; // stuck watchdog
  fartAt?: number; // Mom only: when she last let one rip
  fartSpot?: Pt; // where the cloud hangs (art px)
};

const SIZES: Record<LevelId, [number, number]> = {
  main: [HOUSE_WIDTH, HOUSE_DEPTH], upstairs: [UP_WIDTH, UP_DEPTH],
  basement: [BASE_WIDTH, BASE_DEPTH], yard: [YARD_WIDTH, YARD_DEPTH],
};

/** Who guards which floor. A null palette = a Sasquatch. */
const ROSTER: [string, LevelId, CharacterPalette | null, string][] = [
  ["Mom", "main", MOM_PALETTE, "/portraits/mom-head.png"],
  ["Dad", "main", DAD_PALETTE, "/portraits/dad-head.png"],
  ["Bubba", "main", BUBBA_PALETTE, "/portraits/bubba-head.png"],
  ["Nic", "upstairs", NICK_PALETTE, "/portraits/nick-head.png"],
  ["Garit", "upstairs", GARIT_PALETTE, "/portraits/garit-head.png"],
  ["Taylor", "basement", TAYLOR, "/portraits/taylor-head.png"],
  ["Michael", "basement", MICHAEL, "/portraits/michael-head.png"],
  ["Sasquatch", "yard", null, ""],
  ["Sasquatch", "yard", null, ""],
  ["Sasquatch", "yard", null, ""],
];
// Level 6 (Lights Out) only: a Sasquatch prowls each indoor floor too, no flashlight. Each walks one of the
// family's loops on that floor backwards (so every leg is a known-walkable one), starting halfway round it.
const NIGHT_PROWLERS: [LevelId, number][] = [["main", 0], ["upstairs", 3], ["basement", 5]]; // [floor, ROSTER slot to borrow]
let currentLevel = 1;
const routeFor = (slot: number) => {
  if (slot < ROSTER.length) return routeSet[slot];
  const r = [...routeSet[NIGHT_PROWLERS[slot - ROSTER.length][1]]].reverse();
  const h = Math.floor(r.length / 2); // start halfway round, away from the family member who walks it
  return [...r.slice(h), ...r.slice(0, h)];
};

/**
 * Patrol loops per Snack Thief level (1–5), one per ROSTER entry in the same order. Picked by analyzing each floor's
 * walkable grid: candidate loops were scored on how much of the floor, the snacks and their approaches, and the
 * chokepoints they watch, and how well a floor's guards split it up (less overlap = harder); level 1 matches the old
 * hand-made routes' difficulty, and each level up is harder. Every waypoint is open floor and every leg is pathable.
 * Nobody starts within 10 ft of a stair/door arrival (main floor: kitchen, living room or garage only) and guards on a
 * floor start at least 6 ft apart.
 */
const ROUTES: Pt[][][] = [
  [ // level 1
    // main: hardness 0.174
    [{ x: 21, y: 27 }, { x: 6, y: 33 }, { x: 28.5, y: 42 }, { x: 6, y: 22.5 }, { x: 19.5, y: 12 }], // Mom
    [{ x: 4.5, y: 37.5 }, { x: 24, y: 33 }, { x: 15, y: 42 }], // Dad
    [{ x: 13.5, y: 3 }, { x: 3, y: 18 }, { x: 22.5, y: 37.5 }, { x: 27, y: 12 }], // Bubba
    // upstairs: hardness 0.084
    [{ x: 40.5, y: 10.5 }, { x: 24, y: 25.5 }, { x: 27, y: 30 }], // Nic
    [{ x: 46.5, y: 10.5 }, { x: 54, y: 10.5 }, { x: 22.5, y: 33 }], // Garit
    // basement: hardness 0.089
    [{ x: 45, y: 12 }, { x: 63, y: 16.5 }, { x: 45, y: 6 }, { x: 21, y: 10.5 }, { x: 28.5, y: 13.5 }, { x: 37.5, y: 10.5 }], // Taylor
    [{ x: 61.5, y: 10.5 }, { x: 10.5, y: 9 }, { x: 54, y: 10.5 }], // Michael
    // yard: hardness 0.082
    [{ x: 10.5, y: 37.5 }, { x: 18, y: 31.5 }, { x: 76.5, y: 15 }], // Sasquatch
    [{ x: 54, y: 22.5 }, { x: 45, y: 12 }, { x: 46.5, y: 3 }, { x: 54, y: 10.5 }, { x: 64.5, y: 9 }], // Sasquatch
    [{ x: 48, y: 36 }, { x: 34.5, y: 28.5 }, { x: 27, y: 33 }, { x: 25.5, y: 24 }, { x: 36, y: 13.5 }], // Sasquatch
  ],
  [ // level 2
    // main: hardness 0.195
    [{ x: 18, y: 31.5 }, { x: 28.5, y: 31.5 }, { x: 16.5, y: 22.5 }], // Mom
    [{ x: 15, y: 16.5 }, { x: 27, y: 12 }, { x: 31.5, y: 10.5 }, { x: 30, y: 13.5 }, { x: 33, y: 16.5 }, { x: 28.5, y: 19.5 }], // Dad
    [{ x: 28.5, y: 42 }, { x: 25.5, y: 16.5 }, { x: 6, y: 15 }], // Bubba
    // upstairs: hardness 0.120
    [{ x: 24, y: 25.5 }, { x: 15, y: 22.5 }, { x: 4.5, y: 4.5 }, { x: 12, y: 12 }, { x: 36, y: 9 }, { x: 31.5, y: 18 }], // Nic
    [{ x: 13.5, y: 18 }, { x: 12, y: 4.5 }, { x: 6, y: 21 }], // Garit
    // basement: hardness 0.122
    [{ x: 70.5, y: 3 }, { x: 66, y: 33 }, { x: 76.5, y: 33 }], // Taylor
    [{ x: 61.5, y: 10.5 }, { x: 52.5, y: 30 }, { x: 49.5, y: 16.5 }, { x: 54, y: 10.5 }], // Michael
    // yard: hardness 0.117
    [{ x: 82.5, y: 33 }, { x: 61.5, y: 33 }, { x: 66, y: 19.5 }, { x: 73.5, y: 28.5 }], // Sasquatch
    [{ x: 37.5, y: 45 }, { x: 25.5, y: 42 }, { x: 31.5, y: 61.5 }], // Sasquatch
    [{ x: 13.5, y: 46.5 }, { x: 88.5, y: 25.5 }, { x: 46.5, y: 3 }], // Sasquatch
  ],
  [ // level 3
    // main: hardness 0.217
    [{ x: 18, y: 31.5 }, { x: 33, y: 16.5 }, { x: 37.5, y: 13.5 }, { x: 16.5, y: 22.5 }, { x: 28.5, y: 36 }], // Mom
    [{ x: 3, y: 42 }, { x: 15, y: 42 }, { x: 21, y: 27 }, { x: 36, y: 7.5 }], // Dad
    [{ x: 4.5, y: 10.5 }, { x: 3, y: 18 }, { x: 19.5, y: 3 }], // Bubba
    // upstairs: hardness 0.157
    [{ x: 24, y: 25.5 }, { x: 16.5, y: 9 }, { x: 37.5, y: 3 }, { x: 22.5, y: 7.5 }], // Nic
    [{ x: 42, y: 34.5 }, { x: 22.5, y: 33 }, { x: 13.5, y: 28.5 }, { x: 3, y: 13.5 }, { x: 64.5, y: 3 }, { x: 55.5, y: 28.5 }], // Garit
    // basement: hardness 0.156
    [{ x: 27, y: 4.5 }, { x: 58.5, y: 27 }, { x: 45, y: 12 }, { x: 40.5, y: 4.5 }], // Taylor
    [{ x: 76.5, y: 22.5 }, { x: 3, y: 22.5 }, { x: 58.5, y: 33 }], // Michael
    // yard: hardness 0.152
    [{ x: 72, y: 3 }, { x: 64.5, y: 9 }, { x: 85.5, y: 12 }, { x: 96, y: 13.5 }, { x: 93, y: 3 }, { x: 81, y: 3 }], // Sasquatch
    [{ x: 22.5, y: 54 }, { x: 10.5, y: 61.5 }, { x: 13.5, y: 46.5 }, { x: 25.5, y: 42 }, { x: 31.5, y: 52.5 }], // Sasquatch
    [{ x: 99, y: 40.5 }, { x: 111, y: 3 }, { x: 102, y: 6 }, { x: 34.5, y: 28.5 }, { x: 31.5, y: 61.5 }, { x: 87, y: 61.5 }], // Sasquatch
  ],
  [ // level 4
    // main: hardness 0.238
    [{ x: 9, y: 40.5 }, { x: 25.5, y: 22.5 }, { x: 12, y: 21 }, { x: 43.5, y: 13.5 }, { x: 34.5, y: 12 }, { x: 3, y: 42 }], // Mom
    [{ x: 15, y: 36 }, { x: 22.5, y: 37.5 }, { x: 28.5, y: 36 }, { x: 18, y: 31.5 }], // Dad
    [{ x: 10.5, y: 13.5 }, { x: 7.5, y: 12 }, { x: 18, y: 9 }, { x: 22.5, y: 13.5 }, { x: 25.5, y: 16.5 }], // Bubba
    // upstairs: hardness 0.193
    [{ x: 42, y: 34.5 }, { x: 7.5, y: 12 }, { x: 37.5, y: 18 }, { x: 54, y: 24 }, { x: 52.5, y: 19.5 }], // Nic
    [{ x: 27, y: 18 }, { x: 24, y: 25.5 }, { x: 27, y: 30 }, { x: 22.5, y: 33 }], // Garit
    // basement: hardness 0.189
    [{ x: 27, y: 4.5 }, { x: 45, y: 6 }, { x: 58.5, y: 33 }, { x: 3, y: 4.5 }], // Taylor
    [{ x: 54, y: 43.5 }, { x: 55.5, y: 18 }, { x: 69, y: 7.5 }], // Michael
    // yard: hardness 0.187
    [{ x: 6, y: 52.5 }, { x: 10.5, y: 61.5 }, { x: 13.5, y: 46.5 }, { x: 10.5, y: 37.5 }], // Sasquatch
    [{ x: 103.5, y: 19.5 }, { x: 99, y: 40.5 }, { x: 99, y: 61.5 }], // Sasquatch
    [{ x: 82.5, y: 33 }, { x: 37.5, y: 45 }, { x: 64.5, y: 9 }, { x: 85.5, y: 12 }], // Sasquatch
  ],
  [ // level 5
    // main: hardness 0.260
    [{ x: 6, y: 15 }, { x: 43.5, y: 13.5 }, { x: 36, y: 7.5 }, { x: 31.5, y: 10.5 }], // Mom
    [{ x: 13.5, y: 3 }, { x: 16.5, y: 22.5 }, { x: 6, y: 33 }, { x: 37.5, y: 13.5 }, { x: 34.5, y: 12 }, { x: 27, y: 12 }], // Dad
    [{ x: 15, y: 42 }, { x: 24, y: 33 }, { x: 18, y: 31.5 }], // Bubba
    // upstairs: hardness 0.230
    [{ x: 46.5, y: 27 }, { x: 31.5, y: 18 }, { x: 27, y: 30 }, { x: 24, y: 25.5 }, { x: 13.5, y: 18 }, { x: 40.5, y: 10.5 }], // Nic
    [{ x: 51, y: 31.5 }, { x: 55.5, y: 28.5 }, { x: 63, y: 25.5 }, { x: 54, y: 24 }], // Garit
    // basement: hardness 0.222
    [{ x: 48, y: 36 }, { x: 58.5, y: 33 }, { x: 61.5, y: 10.5 }, { x: 69, y: 16.5 }, { x: 49.5, y: 16.5 }], // Taylor
    [{ x: 31.5, y: 9 }, { x: 40.5, y: 4.5 }, { x: 25.5, y: 9 }], // Michael
    // yard: hardness 0.222
    [{ x: 103.5, y: 19.5 }, { x: 96, y: 13.5 }, { x: 102, y: 30 }], // Sasquatch
    [{ x: 31.5, y: 52.5 }, { x: 31.5, y: 61.5 }, { x: 54, y: 22.5 }, { x: 111, y: 39 }], // Sasquatch
    [{ x: 18, y: 31.5 }, { x: 13.5, y: 46.5 }, { x: 25.5, y: 42 }], // Sasquatch
  ],
];
let routeSet = ROUTES[0];

// Difficulty per Snack Thief level (1–5). Level 1 is the "harder" tuning the user liked; Phoebe runs ~12.6 ft/s, so even
// level 5 chasers can be outrun, just barely.
const LEVEL_TUNING: Partial<typeof GUARD_TUNING>[] = [
  { patrolSpeed: 5, chaseSpeed: 10.5, returnSpeed: 5.5, pauseMs: 700, sightRange: 10, sightConeDeg: 120, noticeRadius: 3,
    alertMs: 250, loseInterestMs: 7000, catchRadius: 1.15, stunMs: 1000, barkCooldownMs: 5000, grabOnFurniture: false, followStairs: false, sprintMs: 0 },
  { patrolSpeed: 5.5, chaseSpeed: 11.2, returnSpeed: 6, pauseMs: 600, sightRange: 11, sightConeDeg: 130, noticeRadius: 3,
    alertMs: 200, loseInterestMs: 8000, catchRadius: 1.15, stunMs: 900, barkCooldownMs: 6000, grabOnFurniture: false, followStairs: false, sprintMs: 0 },
  { patrolSpeed: 6, chaseSpeed: 11.8, returnSpeed: 6.5, pauseMs: 500, sightRange: 12, sightConeDeg: 140, noticeRadius: 3.5,
    alertMs: 150, loseInterestMs: 9000, catchRadius: 1.15, stunMs: 800, barkCooldownMs: 7000, grabOnFurniture: true, followStairs: false, sprintMs: 0 },
  { patrolSpeed: 6.5, chaseSpeed: 12.2, returnSpeed: 7, pauseMs: 400, sightRange: 13, sightConeDeg: 150, noticeRadius: 4,
    alertMs: 120, loseInterestMs: 10000, catchRadius: 1.15, stunMs: 700, barkCooldownMs: 8000, grabOnFurniture: true, followStairs: false, sprintMs: 0 },
  { patrolSpeed: 7, chaseSpeed: 12.4, returnSpeed: 7.5, pauseMs: 300, sightRange: 14, sightConeDeg: 160, noticeRadius: 4.5,
    alertMs: 100, loseInterestMs: 11000, catchRadius: 1.15, stunMs: 600, barkCooldownMs: 9000, grabOnFurniture: true, followStairs: false, sprintMs: 1000 },
  // 6 "Lights Out": dark house; they only see what their flashlight beam (a narrow cone) lights up
  { patrolSpeed: 6.5, chaseSpeed: 12.4, returnSpeed: 7, pauseMs: 400, sightRange: 11, sightConeDeg: 55, noticeRadius: 1.6,
    alertMs: 150, loseInterestMs: 8000, catchRadius: 1.15, stunMs: 800, barkCooldownMs: 7000, grabOnFurniture: true, followStairs: false, sprintMs: 1600 },
];
/** Set how tough the family is for this Snack Thief level (1–5). */
export function setGuardLevel(level: number) {
  const i = Math.max(1, Math.min(LEVEL_TUNING.length, level)) - 1;
  currentLevel = i + 1;
  Object.assign(GUARD_TUNING, LEVEL_TUNING[i]);
  routeSet = ROUTES[Math.min(i, ROUTES.length - 1)]; // picked up by makeGuards / resetGuards (level 6 walks level 5's routes)
}

let lastBark = -Infinity;
let graceUntil = -Infinity;

/** Tess just came onto `level` at (x, y) (stairs, a door, or a respawn): clear the doorway and give her a head start. */
export function guardsArrive(guards: Guard[], level: LevelId, x: number, y: number, now: number, follow = true): void {
  graceUntil = now + GUARD_TUNING.arrivalGraceMs;
  for (const g of guards as GuardState[]) {
    // level 4+: whoever was chasing her follows her through, a couple of seconds behind
    if (follow && GUARD_TUNING.followStairs && g.level !== level && (g.state === "chase" || g.state === "alert")) {
      g.home ??= { level: g.level };
      g.level = level;
      g.x = x; g.y = y;
      g.path = [];
      g.state = "chase";
      g.lastSeen = now + GUARD_TUNING.followDelayMs;
      g.target = { x, y };
      g.hiddenUntil = now + GUARD_TUNING.followDelayMs;
      continue;
    }
    if (g.level !== level || g.home) continue;
    if (Math.hypot(g.x - x, g.y - y) >= GUARD_TUNING.arrivalClearRadius) continue;
    let far = 0;
    g.route.forEach((p, i) => { if (Math.hypot(p.x - x, p.y - y) > Math.hypot(g.route[far].x - x, g.route[far].y - y)) far = i; });
    g.x = g.route[far].x;
    g.y = g.route[far].y;
    g.wp = (far + 1) % g.route.length;
    g.target = g.route[g.wp];
    g.state = "patrol";
    g.path = [];
    g.walk = 0;
    g.pauseUntil = now + 600;
  }
}

export function makeGuards(): Guard[] {
  const cast: [string, LevelId, CharacterPalette | null, string][] = [
    ...ROSTER,
    ...(currentLevel === 6 ? NIGHT_PROWLERS.map(([floor]): [string, LevelId, null, string] => ["Sasquatch", floor, null, ""]) : []),
  ];
  const out: GuardState[] = cast.map(([name, level, pal, head], slot) => ({
    name, level, pal, head, slot, route: routeFor(slot),
    x: routeFor(slot)[0].x, y: routeFor(slot)[0].y, dir: "down", state: "patrol",
    wp: 0, path: [], walk: 0, pauseUntil: 0, nextLook: 0,
    alertUntil: 0, stunUntil: 0, confusedUntil: 0, lastSeen: 0, repathAt: 0, target: routeFor(slot)[0],
  }));
  resetGuards(out);
  return out;
}

export function resetGuards(guards: Guard[]): void {
  lastBark = -Infinity;
  for (const g of guards as GuardState[]) {
    if (g.home) { g.level = g.home.level; g.home = undefined; }
    g.hiddenUntil = undefined;
    g.route = routeFor(g.slot); // the current level's loop
    Object.assign(g, {
      x: g.route[0].x, y: g.route[0].y, dir: "down", state: "patrol",
      wp: 0, path: [], walk: 0, pauseUntil: 0, nextLook: 0,
      alertUntil: 0, stunUntil: 0, confusedUntil: 0, lastSeen: 0, repathAt: 0, target: g.route[0],
    });
  }
}

const dirTo = (dx: number, dy: number): Direction =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
const FACING: Record<Direction, Pt> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const LOOK_ORDER: Direction[] = ["down", "left", "up", "right"];

// Collision is sampled once per level onto a 0.25 ft grid. Asking Game's blockedOn (a scan over every
// solid) thousands of times per pathfind was what made the game lag with several guards chasing.
const CELL = 0.25;
const grids = new Map<LevelId, Uint8Array>(); // 0 = unknown, 1 = open, 2 = blocked
function blockedFast(level: LevelId, x: number, y: number, w: GuardWorld): boolean {
  const [W, H] = SIZES[level], cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
  const cx = Math.round(x / CELL), cy = Math.round(y / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return true;
  let grid = grids.get(level);
  if (!grid) grids.set(level, (grid = new Uint8Array(cols * rows)));
  const i = cy * cols + cx;
  if (!grid[i]) grid[i] = w.blockedOn(level, cx * CELL, cy * CELL) ? 2 : 1; // exact for path-grid points
  return grid[i] === 2;
}
/** Nearest open spot to p (Tess may be up on furniture, which would make the path search flood the whole floor). */
function openNear(level: LevelId, p: Pt, w: GuardWorld): Pt {
  if (!blockedFast(level, p.x, p.y, w)) return p;
  for (let r = 0.5; r <= 3; r += 0.5) {
    for (let a = 0; a < 16; a++) {
      const q = { x: p.x + Math.cos((a / 16) * Math.PI * 2) * r, y: p.y + Math.sin((a / 16) * Math.PI * 2) * r };
      if (!blockedFast(level, q.x, q.y, w)) return q;
    }
  }
  return p;
}

function canSee(g: GuardState, w: GuardWorld): boolean {
  if (w.level !== g.level) return false;
  // fair play: nobody off screen can spot her; they have to be in view (their whole body, roughly)
  if (w.view && (g.x < w.view.x1 + 0.6 || g.x > w.view.x2 - 0.6 || g.y < w.view.y1 + 3.5 || g.y > w.view.y2 - 0.2)) return false;
  const dx = w.px - g.x, dy = w.py - g.y, d = Math.hypot(dx, dy);
  if (d < GUARD_TUNING.noticeRadius) return true;
  if (d > GUARD_TUNING.sightRange) return false;
  const f = FACING[g.dir];
  if ((dx * f.x + dy * f.y) / d < Math.cos((GUARD_TUNING.sightConeDeg / 2) * Math.PI / 180)) return false;
  // Line of sight: step along the ray; anything solid in between hides her.
  const steps = Math.ceil(d / 0.4);
  // the last 3 ft are skipped: the furniture she's standing on (and its backrest) doesn't hide her
  const last = w.pz > 0.05 ? Math.max(1, Math.floor(steps * (1 - 3 / d))) : steps;
  for (let i = 1; i < last; i++) {
    if (blockedFast(g.level, g.x + (dx * i) / steps, g.y + (dy * i) / steps, w)) return false;
  }
  return true;
}

function pathTo(g: GuardState, t: Pt, w: GuardWorld) {
  const [W, H] = SIZES[g.level];
  const to = openNear(g.level, t, w);
  // every cell, not thinned: they walk it without collision checks, so it must not cut furniture corners
  const path = findPath(g.x, g.y, to.x, to.y, W, H, (x, y) => blockedFast(g.level, x, y, w), false);
  // findPath falls back to a straight line when there's no route; guards must never walk through walls
  const direct = path.length === 1 && Math.hypot(to.x - g.x, to.y - g.y) > 0.75;
  g.path = direct ? [] : path;
}

/** Walk along g.path at `speed`; returns true once the path is used up. */
function walkPath(g: GuardState, speed: number, dt: number): boolean {
  let budget = speed * dt;
  while (budget > 0 && g.path.length) {
    const p = g.path[0], dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { g.path.shift(); continue; }
    const s = Math.min(budget, d), mx = (dx / d) * s, my = (dy / d) * s;
    g.dir = dirTo(dx, dy);
    // Just follow the path: every cell on it was already checked as open floor (with room for their feet)
    // by the path search, so re-checking collision here only snagged them on doorway corners.
    g.x += mx;
    g.y += my;
    g.walk += s * GUARD_TUNING.stepsPerFoot;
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

/**
 * Watchdog: if a guard who should be walking hasn't really moved for 1.5 s, re-plan their route; if that
 * happens twice running, move on to their next patrol waypoint. No teleporting, so nobody leaves the house.
 */
function unstick(g: GuardState, w: GuardWorld) {
  const m = (g.moveCheck ??= { x: g.x, y: g.y, at: w.now, tries: 0 });
  const idle = g.state === "stunned" || g.state === "alert" || (g.state === "patrol" && w.now < g.pauseUntil);
  if (idle || Math.hypot(g.x - m.x, g.y - m.y) > 0.4) {
    if (!idle) m.tries = 0;
    m.x = g.x; m.y = g.y; m.at = w.now;
    return;
  }
  if (w.now - m.at < 1500) return;
  m.tries++;
  g.path = []; // re-plan from where they stand
  if (m.tries >= 2) {
    if (g.state === "patrol") g.wp = (g.wp + 1) % g.route.length; // that waypoint isn't working out: try the next
    else if (g.state !== "chase") { g.state = "patrol"; g.pauseUntil = 0; }
    m.tries = 0;
  }
  m.x = g.x; m.y = g.y; m.at = w.now;
}

export function updateGuards(guards: Guard[], dt: number, w: GuardWorld): Guard | null {
  const T = GUARD_TUNING;
  let caught: Guard | null = null;
  const before = (guards as GuardState[]).map((g) => ({ x: g.x, y: g.y }));
  let spotted = false;
  for (const g of guards as GuardState[]) {
    if (w.now < (g.hiddenUntil ?? 0)) continue; // still on their way up/down the stairs
    if (g.home && g.state !== "chase" && g.state !== "alert" && g.state !== "stunned") { // lost her on a strange floor: go home
      g.level = g.home.level;
      g.home = undefined;
      Object.assign(g, { x: g.route[0].x, y: g.route[0].y, state: "patrol", wp: 0, path: [], pauseUntil: 0 });
      continue;
    }
    unstick(g, w);
    if (g.state === "stunned") {
      if (w.now >= g.stunUntil) headBack(g, w);
      else continue;
    }
    const sees = w.now >= graceUntil && w.now >= (g.ignoreUntil ?? 0) && canSee(g, w);
    if (sees) { g.lastSeen = w.now; g.target = { x: w.px, y: w.py }; }
    if (sees) spotted = true;
    if ((g.state === "patrol" || g.state === "return") && sees) {
      callForHelp(guards as GuardState[], g, w);
      g.state = "alert";
      g.alertUntil = w.now + T.alertMs;
      g.walk = 0;
      momFarts(g, w);
    }
    switch (g.state) {
      case "alert":
        if (w.level === g.level) g.dir = dirTo(w.px - g.x, w.py - g.y);
        if (w.now >= g.alertUntil) { g.state = "chase"; g.repathAt = 0; g.chaseStart = w.now; }
        break;
      case "chase":
        if (w.now - g.lastSeen > T.loseInterestMs) { headBack(g, w); break; }
        // up on furniture out of reach (always below level 3; on 3+ when she's too far in to grab, like the
        // middle of a bed): wait long enough and they wander off
        const outOfReach = w.level === g.level && w.pz >= T.catchMaxZ &&
          (!T.grabOnFurniture || (!g.path.length && Math.hypot(w.px - g.x, w.py - g.y) >= T.perchCatchRadius));
        if (outOfReach) {
          g.perchSince ??= w.now;
          if (w.now - g.perchSince > T.perchGiveUpMs) {
            g.perchSince = undefined;
            g.ignoreUntil = w.now + T.perchIgnoreMs;
            headBack(g, w);
            break;
          }
        } else g.perchSince = undefined;
        // reached where she was last seen and she's gone: look around for a moment, then give up
        // (instead of standing frozen on the spot until loseInterestMs runs out)
        if (!g.path.length && w.now - g.lastSeen > 400 && Math.hypot(g.target.x - g.x, g.target.y - g.y) < 1.5) {
          g.walk = 0;
          if (w.now >= g.nextLook) { g.dir = LOOK_ORDER[(LOOK_ORDER.indexOf(g.dir) + 1) % 4]; g.nextLook = w.now + T.lookEveryMs; }
          g.searchSince ??= w.now;
          if (w.now - g.searchSince > T.searchMs) { g.searchSince = undefined; headBack(g, w); }
          break;
        }
        g.searchSince = undefined;
        if (w.now >= g.repathAt) { pathTo(g, g.target, w); g.repathAt = w.now + T.repathMs; }
        walkPath(g, T.chaseSpeed * (w.now - (g.chaseStart ?? -1e9) < T.sprintMs ? T.sprintMult : 1), dt);
        if (!caught && w.level === g.level) {
          const d = Math.hypot(w.px - g.x, w.py - g.y);
          if (w.pz < T.catchMaxZ ? d < T.catchRadius : T.grabOnFurniture && d < T.perchCatchRadius) caught = g;
        }
        break;
      case "return":
        if (walkPath(g, T.returnSpeed, dt)) { g.state = "patrol"; arrive(g, w.now); }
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
        if (walkPath(g, T.patrolSpeed, dt)) arrive(g, w.now);
        break;
    }
  }
  // they shout to each other: while anyone on her floor can see her, every chaser there knows where she is
  if (spotted) {
    for (const g of guards as GuardState[]) {
      if (g.level === w.level && (g.state === "chase" || g.state === "alert")) {
        g.lastSeen = w.now;
        g.target = { x: w.px, y: w.py };
      }
    }
  }
  separate(guards as GuardState[], before, w);
  return caught;
}

/** The one who spotted her shouts: everyone else on the floor within earshot comes running too. */
function callForHelp(gs: GuardState[], by: GuardState, w: GuardWorld) {
  for (const o of gs) {
    if (o === by || o.level !== by.level || (o.state !== "patrol" && o.state !== "return")) continue;
    if (Math.hypot(o.x - by.x, o.y - by.y) > GUARD_TUNING.helpRadius || w.now < (o.ignoreUntil ?? 0)) continue;
    o.state = "alert";
    o.alertUntil = w.now + GUARD_TUNING.alertMs + 150;
    o.lastSeen = w.now;
    o.target = { x: w.px, y: w.py };
    o.walk = 0;
    momFarts(o, w);
  }
}

/** Whenever Mom goes "!", whether she spotted Phoebe herself or heard someone shout, she farts once. */
function momFarts(g: GuardState, w: GuardWorld) {
  if (g.name !== "Mom" || w.now - (g.fartAt ?? -1e9) < 1500) return;
  g.fartAt = w.now;
  playMomFartSnack();
}

/** Guards never stand on top of each other: whoever is farther from Phoebe is pushed back out to arm's length. */
function separate(gs: GuardState[], before: Pt[], w: GuardWorld) {
  const GAP = 2.2;
  for (let i = 0; i < gs.length; i++) {
    for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j];
      if (a.level !== b.level || w.now < (a.hiddenUntil ?? 0) || w.now < (b.hiddenUntil ?? 0)) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d >= GAP) continue;
      const da = Math.hypot(a.x - w.px, a.y - w.py), db = Math.hypot(b.x - w.px, b.y - w.py);
      const [back, front, k] = da > db ? [a, b, i] : [b, a, j];
      // push straight away from the other one; if that's into a wall, fall back to where they were
      const ux = d > 0.01 ? (back.x - front.x) / d : 1, uy = d > 0.01 ? (back.y - front.y) / d : 0;
      const px = front.x + ux * GAP, py = front.y + uy * GAP;
      if (!blockedFast(back.level, px, py, w)) { back.x = px; back.y = py; }
      else { back.x = before[k].x; back.y = before[k].y; }
      back.walk = 0;
    }
  }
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
  return (guards as GuardState[]).filter((g) => g.level === level && now >= (g.hiddenUntil ?? 0)).map((g) => ({
    depth: g.y,
    draw: (ctx: CanvasRenderingContext2D) => {
      const x = g.x * P, y = g.y * P;
      // Stunned: a little startled hop.
      const hop = g.state === "stunned" && now < g.stunUntil - GUARD_TUNING.stunMs + 250 ? 2 : 0;
      // Mom's green fart cloud, hanging where she spotted Tess
      const k = g.fartAt === undefined ? 1 : (now - g.fartAt) / 1300;
      if (k >= 0 && k < 1) {
        if (!g.fartSpot) g.fartSpot = { x, y };
        for (const [dx, dy, r] of [[-7, -10, 2], [-10, -12, 3], [-13, -9, 2], [-11, -7, 2]]) {
          const rr = Math.round(r + k * 2);
          ctx.fillStyle = `rgba(130,190,70,${(0.7 * (1 - k)).toFixed(2)})`;
          ctx.fillRect(g.fartSpot.x + dx - Math.round(k * 4) - rr, g.fartSpot.y + dy - Math.round(k * 3) - rr, rr * 2, rr * 2);
        }
      } else g.fartSpot = undefined;
      if (g.pal) drawWithHead(ctx, x, y - hop, g.pal, g.head, g.dir, g.walk);
      else { // Sasquatches at half size in Snack Thief
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y - hop));
        ctx.scale(0.5, 0.5);
        drawSasquatch(ctx, 0, 0, g.dir === "left" ? -1 : 1, g.walk, now, g.dir === "down" && g.walk === 0);
        ctx.restore();
      }
      const text = g.state === "alert" ? "!" : g.state === "stunned" ? "?!"
        : g.state === "return" && now < g.confusedUntil ? "?" : "";
      if (text) drawSpeechBubble(ctx, x, y - hop - (g.pal ? 36 : 34), text);
    },
  }));
}
