// Placeholder basement: one big concrete-and-carpet room with the stairs going up.
// The real layout comes later.
import type { Solid } from "./houseMap";
import { OUT, px, rect, rng, type Ctx } from "./art/draw";
import { pine, snowField } from "./art/tiles";
import { drawSnow } from "./art/decor";

export const BASE_WIDTH = 28;
export const BASE_DEPTH = 18;

const T = 0.5;
const wall = (x: number, y: number, w: number, h: number, height = 2.5): Solid => ({
  x, y, w, h, kind: "wall", color: "#d9d4cb", height,
});
const thing = (label: string, x: number, y: number, w: number, h: number, color: string, height: number): Solid => ({
  x, y, w, h, kind: "furniture", color, height, label,
});

/** Stairwell in the north-east corner, climbing east back up to the first floor. */
export const BASE_STAIRWELL = { x: 18, y: 1.5, w: 8, h: 3.5 };
/** Stepping this far onto the stairs takes you up. */
export const STAIRS_BACK_UP = { x: 20.5, y: 1.5, w: 5.5, h: 3.5 };
/** Walking into the walk-out door goes out to the yard. */
export const BASEMENT_TO_YARD = { x: 6.3, y: 0.5, w: 3.4, h: 0.55 };
export const FROM_YARD_TO_BASEMENT = { x: 8, y: 2 };
/** Where you arrive coming down: just west of the stairs. */
export const ARRIVE_BASEMENT = { x: 16.5, y: 3.25 };

export const baseSolids: Solid[] = [
  // (nudged off y=0 so it doesn't pick up the first floor's back-wall windows)
  wall(0, 0.001, 6, T),
  // walk-out door to the backyard
  { x: 6, y: 0.001, w: 4, h: T, kind: "door", color: "#a0522d", height: 2.5, label: "Walk-out Door", art: "frontDoor" },
  wall(10, 0.001, BASE_WIDTH - 10, T),
  wall(0, 0, T, BASE_DEPTH),
  wall(BASE_WIDTH - T, 0, T, BASE_DEPTH),
  wall(0, BASE_DEPTH - T, BASE_WIDTH, T, 1.2),
  // railing along the stairwell's south edge
  { x: BASE_STAIRWELL.x, y: BASE_STAIRWELL.y + BASE_STAIRWELL.h, w: BASE_STAIRWELL.w, h: 0.4, kind: "wall", color: "#5c3a24", height: 0.9 },
  // placeholder stuff until the real basement arrives
  thing("Couch", 3, 8, 7, 2.5, "#4f6b8a", 1),
  thing("TV Stand", 3.5, 14.5, 6, 1.2, "#3a2a1e", 1.1),
  thing("Ping Pong Table", 14, 9, 8, 4.5, "#2f6b3a", 1.2),
  thing("Storage Boxes", 1, 1, 3, 3, "#b08a5a", 1.6),
  thing("Furnace", 24, 13.5, 3, 3.5, "#8a8f94", 2.4),
];

let yard: HTMLCanvasElement | null = null;

/** Same snowy yard as the other floors, pre-rendered once. */
function snowYard() {
  const M = 18;
  const c = document.createElement("canvas");
  c.width = px(BASE_WIDTH + M * 2);
  c.height = px(BASE_DEPTH + M * 2);
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.translate(px(M), px(M));
  snowField(g, -px(M), -px(M), c.width, c.height, 77);
  rect(g, px(BASE_WIDTH), 0, px(1.2), px(BASE_DEPTH), "rgba(110,135,175,0.25)");
  for (const [x, y, sz] of [[-4, 4, 8], [-5, 15, 9], [31, 3, 8], [32, 14, 9], [8, 22, 7], [20, 23, 8]]) {
    pine(g, px(x), px(y), sz);
  }
  return c;
}

export function drawBasementGround(ctx: Ctx) {
  rect(ctx, px(-8) - 2000, px(-8) - 2000, px(BASE_WIDTH + 16) + 4000, px(BASE_DEPTH + 16) + 4000, "#dde7f1");
  if (!yard) yard = snowYard();
  ctx.drawImage(yard, -px(18), -px(18));
  // concrete floor
  const w = px(BASE_WIDTH), h = px(BASE_DEPTH);
  rect(ctx, 0, 0, w, h, "#9a9b97");
  const r = rng(91);
  for (let i = 0; i < (w * h) / 10; i++) {
    rect(ctx, Math.floor(r() * w), Math.floor(r() * h), 1, 1, r() < 0.5 ? "#a7a8a4" : "#8d8e8a");
  }
  for (let x = 64; x < w; x += 64) rect(ctx, x, 0, 1, h, "#85867f");
  // big shaggy rug under the couch area
  rect(ctx, px(2) - 1, px(7.5) - 1, px(9) + 2, px(8.5) + 2, OUT);
  rect(ctx, px(2), px(7.5), px(9), px(8.5), "#7a3b3b");
  for (let i = 0; i < 400; i++) {
    rect(ctx, px(2) + Math.floor(r() * px(9)), px(7.5) + Math.floor(r() * px(8.5)), 1, 1, r() < 0.5 ? "#8a4848" : "#6a3030");
  }
  // stairs climbing east, lighter as they rise
  const sx = px(BASE_STAIRWELL.x), sy = px(BASE_STAIRWELL.y), sw = px(BASE_STAIRWELL.w), sh = px(BASE_STAIRWELL.h);
  rect(ctx, sx - 1, sy - 1, sw + 2, sh + 2, OUT);
  const steps = 8, stepW = Math.floor(sw / steps);
  for (let k = 0; k < steps; k++) {
    const v = Math.round(150 + k * 10);
    rect(ctx, sx + k * stepW, sy, k === steps - 1 ? sw - k * stepW : stepW, sh, `rgb(${v},${v - 2},${v - 6})`);
    rect(ctx, sx + k * stepW, sy, 1, sh, "#ffffff");
  }
}

export function drawBasementOverlay(ctx: Ctx, t: number) {
  drawSnow(ctx, t, BASE_WIDTH, BASE_DEPTH, (x, y) =>
    x > px(-0.6) && x < px(BASE_WIDTH + 0.6) && y > px(-2.8) && y < px(BASE_DEPTH + 0.6));
}
