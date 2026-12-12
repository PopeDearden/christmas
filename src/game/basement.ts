// Basement (walk-out), measured off the user's Floorplanner export at ~12.5 px per
// foot (doors ≈ 2.8 ft). Its own coordinate space, about 78.6 × 45 ft.
//
//   bedroom | big room: kitchen run + granite peninsula ... L sectional, armchair, piano | closets
//   closet | bath | utility | angled nook                  | concrete gym (stairs up, treadmill)
//                                                          | long storage room
// The walk-out door in the top wall leads to the backyard, under the deck.
import type { Floor, Solid } from "./houseMap";
import { OUT, px, rect, type Ctx } from "./art/draw";
import { floorTex, pine, rug, snowField } from "./art/tiles";
import { drawSnow } from "./art/decor";

export const BASE_WIDTH = 78.6;
export const BASE_DEPTH = 45.2;

const T = 0.5;
const WALL_H = 2.5;
const wall = (x: number, y: number, w: number, h: number): Solid => ({
  x, y, w, h, kind: "wall", color: "#e9e4da", height: WALL_H, exterior: false, finish: "textured",
});
const low = (x: number, y: number, w: number, h: number): Solid => ({ ...wall(x, y, w, h), height: 1.2, exterior: true });
const thing = (
  label: string, x: number, y: number, w: number, h: number, color: string, height: number, art?: string,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label, art, finish: "textured" });

/** A wall along a diagonal: hidden collision squares + one drawn piece. */
function diag(x1: number, y1: number, x2: number, y2: number): Solid[] {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.2);
  const out: Solid[] = [];
  for (let i = 0; i <= n; i++) {
    const cx = x1 + ((x2 - x1) * i) / n, cy = y1 + ((y2 - y1) * i) / n;
    out.push({ x: cx - T / 2, y: cy - T / 2, w: T, h: T, kind: "wall", color: "#e9e4da", height: 0, art: "hidden" });
  }
  out.push({
    x: Math.min(x1, x2) - T / 2, y: Math.min(y1, y2) - T / 2, w: Math.abs(x2 - x1) + T, h: Math.abs(y2 - y1) + T,
    kind: "wall", color: "#e9e4da", height: WALL_H, art: "diagWall", line: { x1, y1, x2, y2 }, collide: false,
  });
  return out;
}

/** Stairs up, in the gym in the bottom-right. */
export const BASE_STAIRWELL = { x: 65.4, y: 24.8, w: 13, h: 6.4 };
/** Walking onto the top of the stairs (east end) takes you up. */
export const STAIRS_BACK_UP = { x: 71, y: 25, w: 7, h: 6 };
/** Where you arrive coming down: at the foot of the stairs, in the gym. */
export const ARRIVE_BASEMENT = { x: 63.5, y: 28 };
/** The walk-out door in the top wall, out to the backyard under the deck. */
export const BASEMENT_TO_YARD = { x: 45, y: 0.5, w: 7.5, h: 0.55 };
export const FROM_YARD_TO_BASEMENT = { x: 48.8, y: 2 };

const CARPET = "#9a9a9e", BEIGE = "#d8c9a6";
export const baseFloors: Floor[] = [
  { x: 0, y: 1.8, w: 16.6, h: 15.2, color: CARPET, tex: "carpet", label: "Bedroom" },
  { x: 16.6, y: 1.8, w: 16.4, h: 15.2, color: "#f3e2b8", tex: "wood" },
  { x: 33, y: 0, w: 40.6, h: 17, color: "#f3e2b8", tex: "wood" },
  { x: 46.6, y: 17, w: 27, h: 7.2, color: "#f3e2b8", tex: "wood" },
  { x: 33, y: 0, w: 10.6, h: 1.8, color: BEIGE, tex: "carpet" }, // little closet in the top wall
  { x: 0, y: 17, w: 8.2, h: 7.2, color: "#a9a8d8", tex: "carpet", label: "Closet" },
  { x: 8.2, y: 17, w: 8.4, h: 7.2, color: "#cfe3ee", tex: "smalltile", label: "Bath" },
  { x: 16.6, y: 17, w: 8, h: 7.2, color: "#ece6d8", tex: "tile", label: "Utility" },
  { x: 24.6, y: 17, w: 22, h: 7.2, color: BEIGE, tex: "carpet" },
  { x: 73.6, y: 0, w: 5, h: 24.2, color: BEIGE, tex: "carpet" },
  { x: 46.6, y: 24.2, w: 32, h: 16.2, color: "#a9aaa6", tex: "concrete", label: "Gym" },
  { x: 46.6, y: 40.4, w: 32, h: 4.8, color: BEIGE, tex: "carpet", label: "Storage" },
];

export const baseSolids: Solid[] = [
  // ---- outer walls (top walls nudged off y=0 so they skip the first floor's window art)
  { ...wall(0, 1.8, 33, T), windows: [{ x: 5.2, w: 5.6 }, { x: 22.4, w: 5.6 }] },
  wall(33, 0.001, 12, T),
  // walk-out sliding door (45–52.5) to the backyard
  { x: 45, y: 0.001, w: 7.5, h: T, kind: "door", color: "#cfe3ee", height: WALL_H, label: "Walk-out Door", art: "glassDoor" },
  { ...wall(52.5, 0.001, 26.1, T), windows: [{ x: 61.6, w: 5.6 }] },
  wall(33, 0, T, 2.3),
  wall(0, 1.8, T, 22.9),
  wall(78.1, 0, T, 45.2),
  low(0, 23.7, 46.6, T),
  wall(46.1, 24.2, T, 21),
  low(46.6, 44.7, 32, T),

  // ---- little closet in the top wall
  wall(33, 1.8, 3, T), wall(40.6, 1.8, 3, T),

  // ---- bedroom: door on its east wall
  wall(16.6, 1.8, T, 10.6), wall(16.6, 15.2, T, 2),
  // ---- the row under the bedroom: closet | bath | utility
  wall(0, 17, 2.4, T), wall(5.2, 17, 11.4, T), // closet door 2.4–5.2
  wall(8.2, 17, T, 7), // closet | bath
  wall(16.6, 17, T, 0.6), wall(16.6, 20, T, 4.2), // bath door 17.6–20 on its east side
  wall(16.6, 17, 1.4, T), wall(21, 17, 3.6, T), // utility door 18–21 at the top
  wall(24.6, 17, T, 7.2), // utility | nook
  // ---- nook with the angled wall (opening at its lower end)
  wall(24.6, 17, 13.6, T),
  ...diag(38.2, 17.2, 41.6, 20.2),
  wall(46.1, 21.6, T, 2.6),

  // ---- right-hand closets
  wall(73.6, 0, T, 1.2), wall(73.6, 4, T, 16), wall(73.6, 22.8, T, 1.4), // doors 1.2–4 and 20–22.8
  wall(73.6, 5, 5, T),

  // ---- main room / gym wall with the gym door (50.6–53.6)
  wall(46.6, 24.2, 4, T), wall(53.6, 24.2, 25, T),
  // ---- storage room along the bottom, door 50.4–53.2
  wall(46.6, 40.4, 3.8, T), wall(53.2, 40.4, 25.4, T),

  // ---- stairs up (flat), rail on their west side
  {
    x: BASE_STAIRWELL.x, y: BASE_STAIRWELL.y, w: BASE_STAIRWELL.w, h: BASE_STAIRWELL.h, kind: "furniture",
    color: "#f2f2ef", height: 0, label: "Stairs", art: "baseStairs", collide: false, flat: true,
  },
  { ...wall(65.4, 31.2, 13, 0.4), height: 0.9 },

  // ---- furniture
  // bedroom
  thing("Bed", 1, 6, 7.8, 6.8, "#4a4a52", 1.2, "bedW"),
  // bath + utility
  thing("Tub", 8.7, 17.6, 3.7, 6.1, "#f4f4f4", 1, "tubAlcove"),
  thing("Toilet", 13.8, 21.9, 1.7, 2, "#ffffff", 1, "toilet"),
  thing("Sink", 17.4, 21.6, 2.2, 2.3, "#e8e8e8", 1.1),
  thing("Washer", 21.4, 21.8, 2.3, 2.1, "#eef0f2", 1.3, "washer"),
  // kitchen: dark-wood counter run with sink + cooktop, granite peninsula, fridge
  thing("Kitchen Counter", 24.4, 14.8, 14.4, 2.2, "#3a2a20", 1.1, "baseCounter"),
  thing("Peninsula", 38.8, 7.2, 3.6, 9.8, "#9a9aa0", 1.1, "granite"),
  thing("Fridge", 34.6, 12.4, 2.8, 2.4, "#8f969e", 2.8),
  // living area: grey L sectional, cream armchair, black upright piano on the east wall
  thing("Couch", 56.4, 1.8, 12.8, 3.4, "#7d7670", 1, "couchBackGrey"),
  thing("Couch", 56.4, 5.2, 3.4, 11.8, "#7d7670", 1, "couchSideGrey"),
  thing("Armchair", 63.4, 19.4, 3.2, 3, "#efe6d4", 1, "swivel"),
  thing("Piano", 71.4, 9.6, 2.2, 5, "#141416", 2.2, "piano"),
  // gym
  thing("Treadmill", 48, 31.8, 7, 2.6, "#1e1e22", 0.9),
  thing("Dumbbells", 48.6, 28.8, 2.4, 1, "#2a2a2e", 0.5),
];

let cache: HTMLCanvasElement | null = null;
const M = 18;

function build() {
  const c = document.createElement("canvas");
  c.width = px(BASE_WIDTH + M * 2);
  c.height = px(BASE_DEPTH + M * 2);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(M), px(M));
  snowField(ctx, -px(M), -px(M), c.width, c.height, 77); // same snowy yard as every floor
  baseFloors.forEach((f, i) => floorTex(ctx, f, 60 + i));
  // round grey rug in the nook
  for (let dy = -14; dy <= 14; dy++) {
    const hw = Math.round(Math.sqrt(196 - dy * dy) * 1.25);
    rect(ctx, px(41) - hw, px(20.6) + Math.round(dy * 0.8), hw * 2, 1, dy * dy > 150 ? "#6e6e74" : "#8d8d93");
  }
  rug(ctx, 59, 7.5, 9, 7, "#2f5a3c", "#e9dcc0", "#9e2b2b", "#d9b25c"); // in front of the sectional
  for (const [x, y, sz] of [[-5, 8, 8], [-5, 30, 9], [83, 6, 8], [83, 34, 9], [20, 50, 7], [60, 50, 8]]) {
    pine(ctx, px(x), px(y), sz);
  }
  for (const s of baseSolids) { // soft shading under walls
    if (s.kind !== "wall") continue;
    const x = px(s.x), y = px(s.y), w = px(s.x + s.w) - x, h = px(s.y + s.h) - y;
    rect(ctx, x, y + h, w, 3, "rgba(60,35,20,0.14)");
  }
  return c;
}

export function drawBasementGround(ctx: Ctx) {
  if (!cache) cache = build();
  rect(ctx, -px(M) - 2000, -px(M) - 2000, cache.width + 4000, cache.height + 4000, "#dde7f1");
  ctx.drawImage(cache, -px(M), -px(M));
}

/** Snow falls outside the footprint only. */
const inside = (x: number, y: number) => baseFloors.some((f) =>
  x > px(f.x - 0.6) && x < px(f.x + f.w + 0.6) && y > px(f.y - 2.8) && y < px(f.y + f.h + 0.6));
export function drawBasementOverlay(ctx: Ctx, t: number) {
  drawSnow(ctx, t, BASE_WIDTH, BASE_DEPTH, inside);
}

// ---------------------------------------------------------------- sprites

const bx = (s: Solid) => {
  const X = px(s.x), Y = px(s.y);
  return { X, Y, W: px(s.x + s.w) - X, H: px(s.y + s.h) - Y, L: px(s.height) };
};

/** Stairs climbing east: treads lighten as they rise. */
export function drawBaseStairs(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bx(s);
  rect(ctx, X - 1, Y - 1, W + 2, H + 2, OUT);
  const steps = 9, sw = Math.floor(W / steps);
  for (let k = 0; k < steps; k++) {
    const v = 196 + k * 6, x = X + k * sw, w = k === steps - 1 ? W - k * sw : sw;
    rect(ctx, x, Y, w, H, `rgb(${v},${v - 2},${v - 6})`);
    rect(ctx, x, Y, 1, H, "#ffffff");
    rect(ctx, x + 1, Y, 1, H, "#b9b2a5");
  }
}

/** Dark-wood base cabinets with a white top, a black sink and a cooktop. */
export function drawBaseCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bx(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y - L, W, H, "#f4f4f2"); // white counter
  rect(ctx, X, Y + H - L, W, L, "#3a2a20"); // dark-wood fronts
  for (let x = X + 6; x < X + W; x += 12) rect(ctx, x, Y + H - L, 1, L, "#24180f");
  rect(ctx, X + 26, Y - L + 3, 12, 8, "#1c1c20"); // black sink
  rect(ctx, X + 31, Y - L, 2, 4, "#2a2a2e"); // faucet
  rect(ctx, X + 62, Y - L + 3, 14, 10, "#1c1c20"); // cooktop
  for (const [cx, cy] of [[66, 6], [72, 6], [66, 10], [72, 10]]) rect(ctx, X + cx, Y - L + cy, 2, 2, "#555");
}

/** Speckled granite peninsula. */
export function drawGranite(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bx(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y - L, W, H, "#a2a2a8");
  for (let i = 0; i < (W * H) / 4; i++) {
    const n = Math.sin(i * 12.9898) * 43758.5453, f = n - Math.floor(n);
    rect(ctx, X + Math.floor(f * W), Y - L + Math.floor(((f * 7.3) % 1) * H), 1, 1, f < 0.5 ? "#8a8a90" : "#c4c4ca");
  }
  rect(ctx, X, Y + H - L, W, L, "#3a2a20");
}

/** Black upright piano against the east wall: keys facing into the room (west). */
export function drawPiano(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bx(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y - L, W, H, "#1c1c20"); // top
  rect(ctx, X + 1, Y - L + 1, W - 2, 1, "#3a3a42"); // shine
  rect(ctx, X, Y + H - L, W, L, "#141416"); // body
  // keyboard on its west side
  rect(ctx, X - 4, Y - L + 6, 4, H - 10, OUT);
  rect(ctx, X - 3, Y - L + 7, 3, H - 12, "#f4f4f2");
  for (let y = Y - L + 8; y < Y - L + H - 5; y += 2) rect(ctx, X - 1, y, 1, 1, "#141416");
  rect(ctx, X - 6, Y - L + 10, 2, H - 18, "#2a2a2e"); // bench
}
