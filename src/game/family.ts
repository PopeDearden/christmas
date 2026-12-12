// Mom (on the living-room couch with her laptop) and Nick (soaking in the
// upstairs bathtub). Both give the dog bacon.
import type { CharacterPalette } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

/** Dark brown bob with side-swept bangs, green top. */
export const MOM_PALETTE: CharacterPalette = {
  skin: "#efc6a8", hair: "#4a2c20", shirt: "#2f7a45", pants: "#3e4a5e", shoes: "#2a2a2e",
  hairStyle: "short", // her chin-length bob's sides are drawn in drawMom
};
/** On the main (back) section of the sectional, facing forward (feet). */
export const MOM_SPOT = { x: 9.6, y: 8.2 };

let momHead: HTMLImageElement | null = null, momShocked: HTMLImageElement | null = null;

/** Mom sitting on the couch facing us, laptop open on her lap below her chin. */
export function drawMom(ctx: Ctx, x: number, y: number, t: number, fartStart = -1e9) {
  x = Math.round(x);
  y = Math.round(y);
  const p = (px: number, py: number, w: number, h: number, c: string) => rect(ctx, x + px, y + py, w, h, c);
  // raised onto the seat; the stock sprite's legs are hidden, her lap is drawn below
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 12, y - 60, 24, 46);
  ctx.clip();
  drawCharacter(ctx, x, y - 6, "down", 0, MOM_PALETTE);
  ctx.restore();
  const hx = x - 10, hy = y - 6 - 32;
  // fuller chin-length bob framing her face: volume on top with a side part,
  // two-pixel sides puffing just past her cheeks and curling in at the chin,
  // and a swept fringe that stays clear of her eyes
  // her head, from a pixel-art portrait, drawn at half scale for 2x detail
  if (!momHead && typeof Image !== "undefined") {
    momHead = new Image();
    momHead.src = "/portraits/mom-head.png";
    momShocked = new Image();
    momShocked.src = "/portraits/mom-shocked.png";
  }
  // shocked face while her fart cloud is out (and a beat after)
  const shocked = t - fartStart >= 0 && t - fartStart < 1700 && momShocked?.complete && momShocked.width;
  const face = shocked ? momShocked : momHead;
  if (face && face.complete && face.width) {
    ctx.drawImage(face, hx + 10 - face.width / 4, hy + 21 - face.height / 2, face.width / 2, face.height / 2);
  }
  // lap toward us: thighs on the seat, knees, shins down to the floor
  p(-6, -15, 12, 4, OUT); p(-5, -14, 10, 2, MOM_PALETTE.pants);
  p(-5, -11, 4, 6, OUT); p(1, -11, 4, 6, OUT);
  p(-4, -11, 2, 5, MOM_PALETTE.pants); p(2, -11, 2, 5, MOM_PALETTE.pants);
  p(-5, -6, 4, 2, MOM_PALETTE.shoes); p(1, -6, 4, 2, MOM_PALETTE.shoes);
  // laptop on her lap: we see the back of the silver lid, low enough to clear her face
  p(-5, -21, 10, 7, OUT); p(-4, -20, 8, 5, "#c9ced3"); p(-4, -20, 8, 1, "#e6e9ec");
  p(-1, -18, 2, 1, "#f4f6f8"); // logo
  // the screen's glow spilling over the top edge of the lid
  const glow = Math.abs(Math.sin(t / 400)) > 0.5 ? "#bfe0ff" : "#9fd0ff";
  p(-3, -21, 6, 1, glow);
  // a little green fart cloud puffs out from beside her on the couch (timed by the game)
  const k = (t - fartStart) / 1300;
  if (k >= 0 && k < 1) {
    for (const [dx, dy, r] of [[7, -12, 2], [10, -14, 3], [13, -11, 2], [11, -9, 2]]) {
      const rr = Math.round(r + k * 2);
      ctx.fillStyle = `rgba(130,190,70,${(0.7 * (1 - k)).toFixed(2)})`;
      ctx.fillRect(x + dx + Math.round(k * 4) - rr, y + dy - Math.round(k * 3) - rr, rr * 2, rr * 2);
    }
  }
}

/** Curly auburn hair, cream hoodie. */
export const NICK_PALETTE: CharacterPalette = {
  skin: "#f1c8ac", hair: "#9a5a32", shirt: "#e8dcc6", pants: "#3e4a5e", shoes: "#2a2a2e",
  hairStyle: "curly",
};
/** Soaking in the full bath's tub at the back of the second floor (feet). */
export const NICK_SPOT = { x: 23.2, y: 5.3 };

let nickHead: HTMLImageElement | null = null;

/** Nick in the bath: just head and shoulders above a tub full of bubbles, with steam. */
export function drawNick(ctx: Ctx, x: number, y: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  // bare chest and shoulders above the waterline (y - 15), in his portrait's skin tone
  const SK = "#fcb490", SKD = "#f09c78", SO = "#5a2e22";
  const c = (px: number, py: number, w: number, h: number, col: string) => rect(ctx, x + px, y + py, w, h, col);
  c(-9, -24, 18, 1, SO); c(-10, -23, 20, 9, SO); // outline
  c(-8, -23, 16, 1, SK); c(-9, -22, 18, 8, SK); // shoulders and chest
  c(-9, -22, 1, 8, SKD); c(8, -22, 1, 8, SKD); // arms' shading at the sides
  c(-4, -21, 3, 1, SKD); c(1, -21, 3, 1, SKD); // collarbones
  c(-5, -18, 1, 1, SKD); c(4, -18, 1, 1, SKD); // pecs
  if (!nickHead && typeof Image !== "undefined") {
    nickHead = new Image();
    nickHead.src = "/portraits/nick-head.png";
  }
  if (nickHead && nickHead.complete && nickHead.width) { // 2x detail, drawn at half scale; chin on his shoulders
    ctx.drawImage(nickHead, x - nickHead.width / 4, y - 22 - nickHead.height / 2, nickHead.width / 2, nickHead.height / 2);
  }
  // bubble foam piled around him
  const foam: [number, number, number][] = [
    [-11, -16, 3], [-8, -17, 2], [8, -17, 2], [11, -16, 3],
    [-13, -14, 2], [-9, -14, 3], [-4, -14, 3], [0, -14, 3], [4, -14, 3], [9, -14, 3], [13, -14, 2],
  ];
  for (const [fx, fy, r] of foam) {
    const wob = Math.round(Math.sin(t / 300 + fx) * 0.6);
    rect(ctx, x + fx - r, y + fy - r + wob, r * 2, r * 2 - 1, "#dfe9ef");
    rect(ctx, x + fx - r + 1, y + fy - r + wob, r * 2 - 2, 1, "#ffffff");
  }
  // little bubbles floating up and popping
  for (let i = 0; i < 6; i++) {
    const ph = (t / 1400 + i / 6) % 1;
    const bx = x - 10 + ((i * 7) % 21), by = y - 17 - Math.round(ph * 14);
    if (ph < 0.85) {
      rect(ctx, bx, by, 2, 2, "rgba(255,255,255,0.85)");
      rect(ctx, bx, by, 1, 1, "#bfe9fb");
    }
  }
  // steam drifting up
  for (let i = 0; i < 7; i++) {
    const ph = (t / 1700 + i / 7) % 1;
    const sx = x - 12 + ((i * 5) % 24) + Math.round(Math.sin(t / 450 + i) * 2);
    const sy = y - 22 - Math.round(ph * 26);
    ctx.fillStyle = `rgba(255,255,255,${((1 - ph) * 0.4).toFixed(2)})`;
    ctx.fillRect(sx, sy, 3, 2);
    ctx.fillRect(sx + 1, sy - 2, 2, 2);
  }
}
