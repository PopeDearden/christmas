// Placeholder second floor: one carpeted room with the stairwell coming up.
// The real layout comes later from the user's floor plan.
import type { Solid } from "./houseMap";
import { OUT, px, rect, rng, type Ctx } from "./art/draw";

export const UP_WIDTH = 24;
export const UP_DEPTH = 16;

const T = 0.5;
const wall = (x: number, y: number, w: number, h: number, height = 2.5): Solid => ({
  x, y, w, h, kind: "wall", color: "#e9e4da", height,
});

/** The stairwell opening on the east side; walking down into it goes downstairs. */
export const STAIRWELL = { x: 15.5, y: 10, w: 8, h: 3.5 };
/** Stepping this far into the stairwell takes you down. */
export const STAIRS_BACK_DOWN = { x: 18, y: 10, w: 5.5, h: 3.5 };
/** Where you arrive coming up: just west of the stairwell. */
export const ARRIVE_UPSTAIRS = { x: 14, y: 11.75 };

export const upSolids: Solid[] = [
  // (nudged off y=0 so it doesn't pick up the first floor's back-wall windows)
  wall(0, 0.001, UP_WIDTH, T),
  wall(0, 0, T, UP_DEPTH),
  wall(UP_WIDTH - T, 0, T, UP_DEPTH),
  wall(0, UP_DEPTH - T, UP_WIDTH, T, 1.2),
  // railings along the stairwell's north and south edges
  { x: STAIRWELL.x, y: STAIRWELL.y - 0.4, w: STAIRWELL.w, h: 0.4, kind: "wall", color: "#5c3a24", height: 0.9 },
  { x: STAIRWELL.x, y: STAIRWELL.y + STAIRWELL.h, w: STAIRWELL.w, h: 0.4, kind: "wall", color: "#5c3a24", height: 0.9 },
  // placeholder furniture until the real upstairs arrives
  { x: 2, y: 1, w: 6, h: 7, kind: "furniture", color: "#a8282b", height: 1.2, label: "Bed" },
  { x: 10, y: 0.6, w: 4, h: 1.6, kind: "furniture", color: "#9c6b3f", height: 1.6, label: "Dresser" },
];

export function drawUpstairsGround(ctx: Ctx) {
  // night outside
  rect(ctx, px(-8), px(-8), px(UP_WIDTH + 16), px(UP_DEPTH + 16), "#141b2b");
  // cozy carpet with a little fleck
  const x = 0, y = 0, w = px(UP_WIDTH), h = px(UP_DEPTH);
  rect(ctx, x, y, w, h, "#b9a07f");
  const r = rng(77);
  for (let i = 0; i < (w * h) / 6; i++) {
    rect(ctx, Math.floor(r() * w), Math.floor(r() * h), 1, 1, r() < 0.5 ? "#c4ab8a" : "#ab9372");
  }
  // round rag rug in the middle
  const cx = px(9), cy = px(10);
  for (let ring = 0; ring < 5; ring++) {
    const rr = 22 - ring * 4;
    const col = ["#2f6b3a", "#e9dcc0", "#a8282b", "#e9dcc0", "#2f6b3a"][ring];
    for (let dy = -rr; dy <= rr; dy++) {
      const half = Math.round(Math.sqrt(rr * rr - dy * dy) * 1.4);
      rect(ctx, cx - half, cy + Math.round(dy * 0.7), half * 2, 1, col);
    }
  }
  // stairwell: steps dropping east, back down to the first floor
  const sx = px(STAIRWELL.x), sy = px(STAIRWELL.y), sw = px(STAIRWELL.w), sh = px(STAIRWELL.h);
  rect(ctx, sx - 1, sy - 1, sw + 2, sh + 2, OUT);
  const steps = 8, stepW = Math.floor(sw / steps);
  for (let k = 0; k < steps; k++) {
    const v = Math.round(206 - k * 14);
    rect(ctx, sx + k * stepW, sy, k === steps - 1 ? sw - k * stepW : stepW, sh, `rgb(${v},${v - 2},${v - 6})`);
    rect(ctx, sx + k * stepW, sy, 1, sh, "#ffffff");
  }
}
