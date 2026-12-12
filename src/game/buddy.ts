// A second doodle who follows the player around: same coloring, a slightly longer
// body, a little pink bow, and very hyper (zoomies around you, happy hops).
import type { Direction } from "./art/types";
import { rect, type Ctx } from "./art/draw";
import { drawDoodle } from "./art/doodle";

export type Buddy = {
  x: number; y: number; z: number; vz: number; dir: Direction; walk: number;
  zoomUntil: number; zoomAngle: number; nextZoom: number; nextHop: number;
};

export const makeBuddy = (x: number, y: number): Buddy => ({
  x, y, z: 0, vz: 0, dir: "down", walk: 0, zoomUntil: 0, zoomAngle: 0, nextZoom: 3000, nextHop: 1500,
});

/** Put her right beside the player (after changing floors, or if she gets stuck). */
export function placeBuddy(b: Buddy, x: number, y: number) {
  b.x = x + 2.8;
  b.y = y + 1;
  b.z = 0;
  b.vz = 0;
}

/**
 * Follow the player; every few seconds do zoomies (a fast lap around them), and
 * hop for joy now and then. `blocked` keeps her out of walls and furniture.
 */
export function updateBuddy(
  b: Buddy, px: number, py: number, dt: number, now: number, blocked: (x: number, y: number) => boolean,
) {
  // happy hops
  if (now > b.nextHop && b.z === 0) {
    b.vz = 6;
    b.nextHop = now + 1200 + Math.random() * 2500;
  }
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 30 * dt;
    b.z = Math.max(0, b.z + b.vz * dt);
    if (b.z === 0) b.vz = 0;
  }
  // pick a target: a lap around the player during zoomies, otherwise just behind them
  if (now > b.nextZoom) {
    b.zoomUntil = now + 1800;
    b.zoomAngle = Math.atan2(b.y - py, b.x - px);
    b.nextZoom = now + 5000 + Math.random() * 5000;
  }
  let tx: number, ty: number, speed: number;
  if (now < b.zoomUntil) {
    b.zoomAngle += 5 * dt;
    tx = px + Math.cos(b.zoomAngle) * 5;
    ty = py + Math.sin(b.zoomAngle) * 3.6;
    speed = 13;
  } else {
    // hang back a few feet: only come over once she's drifted more than ~3.5 ft away
    const away = Math.hypot(px - b.x, py - b.y);
    if (away < 3.5) {
      b.walk = 0;
      b.dir = px < b.x ? "left" : "right";
      return;
    }
    const a = Math.atan2(b.y - py, b.x - px);
    tx = px + Math.cos(a) * 3;
    ty = py + Math.sin(a) * 3;
    speed = 8.5;
  }
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
  if (Math.hypot(px - b.x, py - b.y) > 14) { // way behind (stuck behind a wall): catch up
    placeBuddy(b, px, py);
    return;
  }
  if (d < 0.25) {
    b.walk = 0;
    b.dir = px < b.x ? "left" : "right";
    return;
  }
  const st = Math.min(d, speed * dt);
  const mx = (dx / d) * st, my = (dy / d) * st;
  if (!blocked(b.x + mx, b.y)) b.x += mx;
  if (!blocked(b.x, b.y + my)) b.y += my;
  b.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
  b.walk += st * 1.6;
}

/** Same golden doodle, 4 px longer in the body, with a pink bow on her head. */
export function drawBuddy(ctx: Ctx, b: Buddy, x: number, y: number) {
  const lift = Math.round(b.z * 8);
  if (lift > 0) rect(ctx, Math.round(x) - 5, Math.round(y) - 1, 10, 2, "rgba(40,25,10,0.2)");
  drawDoodle(ctx, x, y - lift, b.dir, b.walk, 4);
  // pink bow on top of her head
  const side = b.dir === "left" ? -1 : b.dir === "right" ? 1 : 0;
  const bx = Math.round(x) + side * 7, by = Math.round(y) - lift - 21;
  rect(ctx, bx - 3, by, 2, 2, "#ff7eb6"); rect(ctx, bx + 1, by, 2, 2, "#ff7eb6");
  rect(ctx, bx - 1, by, 2, 2, "#d9408a");
}
