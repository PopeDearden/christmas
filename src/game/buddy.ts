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
 * speeds, pauses for a moment, and hops for joy now and then. She picks spots she
 * can reach in a straight line; if low furniture is in the way she hops up onto it
 * and over instead of running into it.
 * `blocked(x, y, z)`: can she stand there at height z? `groundAt(x, y, z)`: what's under her.
 */
export function updateBuddy(
  b: Buddy, dt: number, now: number,
  blocked: (x: number, y: number, z: number) => boolean,
  groundAt: (x: number, y: number, z: number) => number,
) {
  // gravity: land on the floor or on whatever furniture she's over
  const ground = groundAt(b.x, b.y, b.z);
  if (b.vz !== 0 || b.z > ground) {
    b.vz -= 30 * dt;
    b.z += b.vz * dt;
    if (b.z <= ground) {
      b.z = ground;
      b.vz = 0;
    }
  }
  const onGround = b.vz === 0 && b.z <= ground + 0.01;
  if (now > b.nextHop && onGround) { // happy hop
    b.vz = 6;
    b.nextHop = now + 1200 + Math.random() * 2500;
  }
  const clearLine = (x: number, y: number) => {
    const n = Math.ceil(Math.hypot(x - b.x, y - b.y) / 0.4);
    for (let i = 1; i <= n; i++) {
      if (blocked(b.x + ((x - b.x) * i) / n, b.y + ((y - b.y) * i) / n, 0)) return false;
    }
    return true;
  };
  const pickNew = () => {
    for (let i = 0; i < 30; i++) {
      const x = ROOM.x1 + Math.random() * (ROOM.x2 - ROOM.x1), y = ROOM.y1 + Math.random() * (ROOM.y2 - ROOM.y1);
      // mostly spots she can run straight to; now and then one past furniture (she'll hop it)
      if (!blocked(x, y, 0) && (clearLine(x, y) || (i > 20 && Math.random() < 0.3))) {
        b.tx = x;
        b.ty = y;
        break;
      }
    }
    b.speed = 7 + Math.random() * 6;
    b.stuckSince = now;
  };
  if (now < b.restUntil) {
    b.walk = 0;
    return;
  }
  const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
  if (d < 0.3 || now - b.stuckSince > 3000) {
    b.restUntil = now + 200 + Math.random() * 900;
    pickNew();
    return;
  }
  const st = Math.min(d, b.speed * dt);
  const mx = (dx / d) * st, my = (dy / d) * st;
  const look = 0.7; // check a little way ahead so she hops before bumping
  const ahead = blocked(b.x + (dx / d) * look, b.y + (dy / d) * look, b.z);
  if (ahead && onGround) {
    // something in front: low furniture she can clear → hop; otherwise (a wall) go elsewhere
    if (!blocked(b.x + (dx / d) * look, b.y + (dy / d) * look, 1.5)) b.vz = 8;
    else {
      pickNew();
      return;
    }
  }
  if (!blocked(b.x + mx, b.y, b.z)) b.x += mx;
  if (!blocked(b.x, b.y + my, b.z)) b.y += my;
  b.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
  b.walk += st * 1.6;
}

let tmp: HTMLCanvasElement | null = null;

/** Same doodle, a touch browner, 4 px longer and a row slimmer in the body. */
export function drawBuddy(ctx: Ctx, b: Buddy, x: number, y: number) {
  const lift = Math.round(b.z * 8);
  if (lift > 0) rect(ctx, Math.round(x) - 5, Math.round(y) - 1, 10, 2, "rgba(40,25,10,0.2)");
  // draw her into a small scratch canvas, darken just her pixels, then stamp it in
  if (!tmp) {
    tmp = document.createElement("canvas");
    tmp.width = 40;
    tmp.height = 30;
  }
  const g = tmp.getContext("2d")!;
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, 40, 30);
  drawDoodle(g, 20, 26, b.dir, b.walk, 4);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(150,78,28,0.3)"; // warmer, browner tint (not darker)
  g.fillRect(0, 0, 40, 30);
  // slimmer: drop one row out of her belly (scratch row 17), keeping paws on the ground
  const sx = Math.round(x) - 20, sy = Math.round(y) - lift - 26;
  ctx.drawImage(tmp, 0, 0, 40, 17, sx, sy + 1, 40, 17); // head + back, nudged down a row
  ctx.drawImage(tmp, 0, 18, 40, 12, sx, sy + 18, 40, 12); // legs + paws, where they were
}
