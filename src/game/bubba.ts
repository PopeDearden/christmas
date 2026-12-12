// Bubba: rides a red dirt bike in circles in the garage (main-floor feet), and
// gives the dog bacon. When she comes over he stops and faces her.
import type { CharacterPalette, Direction } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

/** Short dark-brown hair, short brown beard, grey hoodie, jeans. */
export const BUBBA_PALETTE: CharacterPalette = {
  skin: "#f0b48c", hair: "#7a4424", shirt: "#6e6a66", pants: "#3e4a5e", shoes: "#2a2a2e",
  hairStyle: "curly", beard: "#8a5430", glasses: "#3a2418", // side views; facing us he uses his portrait head
};

/** His head (from a pixel-art portrait), drawn at half scale for 2x detail when he faces us. */
let head: HTMLImageElement | null = null, sideHead: HTMLImageElement | null = null;

/** The open part of the garage, beside the Kia. */
const CENTER = { x: 21.5, y: 33.5 };
const RADIUS = 5.2;
const SPEED = 0.9; // radians per second

export type Bubba = { x: number; y: number; angle: number; dir: Direction; wheel: number };

export const makeBubba = (): Bubba => ({ x: CENTER.x + RADIUS, y: CENTER.y, angle: 0, dir: "down", wheel: 0 });

/** Ride around the circle; `stopped` (the dog is close) holds him still, facing her. */
export function updateBubba(b: Bubba, dt: number, stopped: boolean) {
  if (stopped) {
    b.dir = "down";
    return;
  }
  b.angle += SPEED * dt;
  b.x = CENTER.x + Math.cos(b.angle) * RADIUS;
  b.y = CENTER.y + Math.sin(b.angle) * RADIUS * 0.8;
  b.wheel += dt * 14;
  // face the way he's riding: velocity is the circle's tangent
  const vx = -Math.sin(b.angle), vy = Math.cos(b.angle);
  b.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "left" : "right") : vy < 0 ? "up" : "down";
}

const RED = ["#e84a3c", "#c62828", "#8e1b1f"];
const TIRE = "#1c1c20", RIM = "#8f969e", SEAT = "#2a2a2e";

/** Bubba on his dirt bike, feet centered at (x, y) in art pixels. */
export function drawBubba(ctx: Ctx, b: Bubba, x: number, y: number, t: number, moving: boolean) {
  x = Math.round(x);
  y = Math.round(y);
  const p = (px: number, py: number, w: number, h: number, c: string) => rect(ctx, x + px, y + py, w, h, c);
  const side = b.dir === "left" || b.dir === "right";
  const flip = b.dir === "left" ? -1 : 1;
  const sp = (px: number, py: number, w: number, h: number, c: string) => // side-view pixel, mirrored for left
    p(flip === 1 ? px : -px - w, py, w, h, c);
  p(-11, -1, 22, 3, "rgba(30,30,40,0.25)"); // shadow
  const bob = moving ? Math.round(Math.sin(t / 60)) : 0;
  if (side) {
    // wheels with spinning spokes
    for (const wx of [-8, 8]) {
      sp(wx - 4, -8, 8, 8, OUT);
      sp(wx - 3, -7, 6, 6, TIRE);
      sp(wx - 1, -5, 2, 2, RIM);
      const spoke = Math.floor(b.wheel) % 2;
      sp(wx - (spoke ? 2 : 0), -4 - (spoke ? 0 : 2), spoke ? 4 : 1, spoke ? 1 : 4, RIM);
    }
    // frame, tank, fender, exhaust
    sp(-8, -10 + bob, 16, 3, OUT);
    sp(-7, -9 + bob, 14, 2, RED[1]);
    sp(-2, -12 + bob, 7, 3, OUT); sp(-1, -11 + bob, 5, 2, RED[0]); // tank
    sp(5, -13 + bob, 5, 2, OUT); sp(6, -12 + bob, 4, 1, RED[2]); // front fender/number plate
    sp(-11, -9 + bob, 4, 2, "#8f969e"); // exhaust pipe
    sp(8, -16 + bob, 1, 5, "#2a2a2e"); // fork
    sp(6, -17 + bob, 5, 1, "#2a2a2e"); // handlebar
  }
  // the rider, sitting up on the seat, with his pixel-art portrait head (2x detail,
  // drawn at half scale) facing us or in profile; from behind he keeps the stock head
  if (!head && typeof Image !== "undefined") {
    head = new Image();
    head.src = "/portraits/bubba-head.png";
    sideHead = new Image();
    sideHead.src = "/portraits/bubba-side.png";
  }
  const img = b.dir === "down" ? head : side ? sideHead : null;
  const hx = x - 10, hy = y - 6 + bob - 32;
  if (img && img.complete && img.width) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(hx - 4, hy + 18, 28, 20); // body only
    ctx.clip();
    drawCharacter(ctx, x, y - 6 + bob, b.dir, 0, BUBBA_PALETTE);
    ctx.restore();
    const w = img.width / 2, h = img.height / 2, top = hy + 19 - h;
    if (b.dir === "left") {
      ctx.save();
      ctx.translate(hx + 10, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2 - 1, top, w, h);
      ctx.restore();
    } else ctx.drawImage(img, hx + 10 - w / 2 + (side ? 1 : 0), top, w, h);
  } else drawCharacter(ctx, x, y - 6 + bob, b.dir, 0, BUBBA_PALETTE);
  if (side) {
    sp(-6, -11 + bob, 7, 2, SEAT); // seat covers his hips
    sp(2, -7 + bob, 3, 3, "#3e4a5e"); sp(3, -4 + bob, 3, 1, "#2a2a2e"); // leg on the footpeg
  } else {
    // seen head-on / from behind: tire, fender and handlebars across the front
    p(-2, -8, 4, 8, OUT); p(-1, -7, 2, 7, TIRE);
    p(-3, -11 + bob, 6, 3, OUT); p(-2, -10 + bob, 4, 2, RED[1]);
    p(-7, -17 + bob, 14, 1, "#2a2a2e"); // handlebars
    p(-8, -18 + bob, 2, 2, "#2a2a2e"); p(6, -18 + bob, 2, 2, "#2a2a2e");
    if (b.dir === "down") p(-1, -14 + bob, 2, 2, "#fff6c8"); // headlight
    else p(-1, -11 + bob, 2, 1, "#ff4a3a"); // tail light
  }
  // exhaust puffs while riding
  if (moving) {
    for (let i = 0; i < 3; i++) {
      const ph = (t / 500 + i / 3) % 1;
      const ex = side ? -flip * (12 + ph * 6) : 0;
      ctx.fillStyle = `rgba(190,190,195,${((1 - ph) * 0.5).toFixed(2)})`;
      ctx.fillRect(x + Math.round(ex), y - 8 - Math.round(ph * 6), 2, 2);
    }
  }
}
