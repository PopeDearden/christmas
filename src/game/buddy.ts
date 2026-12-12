// A second doodle who follows the player around: same coloring, a slightly longer
// body, a little pink bow, and very hyper (zoomies around you, happy hops).
import type { Direction } from "./art/types";
import { rect, type Ctx } from "./art/draw";
import { drawDoodle } from "./art/doodle";

export type Buddy = {
  x: number; y: number; z: number; vz: number; dir: Direction; walk: number;
  tx: number; ty: number; speed: number; restUntil: number; nextHop: number; stuckSince: number;
};

/** The open great room on the main floor, where she runs laps. */
const ROOM = { x1: 2, x2: 36, y1: 2.5, y2: 23 };

export const makeBuddy = (x: number, y: number): Buddy => ({
  x, y, z: 0, vz: 0, dir: "down", walk: 0, tx: x, ty: y, speed: 10, restUntil: 0, nextHop: 1500, stuckSince: 0,
});

/**
 * Runs around the great room on her own: dashes to random spots at different
 * speeds, pauses for a moment, and hops for joy now and then.
 */
export function updateBuddy(b: Buddy, dt: number, now: number, blocked: (x: number, y: number) => boolean) {
  if (now > b.nextHop && b.z === 0) {
    b.vz = 6;
    b.nextHop = now + 1200 + Math.random() * 2500;
  }
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 30 * dt;
    b.z = Math.max(0, b.z + b.vz * dt);
    if (b.z === 0) b.vz = 0;
  }
  const pickNew = () => {
    for (let i = 0; i < 20; i++) {
      const x = ROOM.x1 + Math.random() * (ROOM.x2 - ROOM.x1), y = ROOM.y1 + Math.random() * (ROOM.y2 - ROOM.y1);
      if (!blocked(x, y)) {
        b.tx = x;
        b.ty = y;
        break;
      }
    }
    b.speed = 7 + Math.random() * 7;
    b.stuckSince = now;
  };
  if (now < b.restUntil) {
    b.walk = 0;
    return;
  }
  const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
  if (d < 0.3 || now - b.stuckSince > 2500) { // arrived (or snagged on furniture): catch a breath, then off again
    b.restUntil = now + 200 + Math.random() * 900;
    pickNew();
    return;
  }
  const st = Math.min(d, b.speed * dt);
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
