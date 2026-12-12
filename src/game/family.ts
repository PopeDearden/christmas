// Mom (on the living-room couch with her laptop) and Nick (soaking in the
// upstairs bathtub). Both give the dog bacon.
import type { CharacterPalette } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

/** Dark brown bob with side-swept bangs, grey knit jacket over a white collar. */
export const MOM_PALETTE: CharacterPalette = {
  skin: "#efc6a8", hair: "#4a2c20", shirt: "#6a686e", pants: "#3e4a5e", shoes: "#2a2a2e",
  hairStyle: "long",
};
/** On the side part of the sectional, facing the fireplace on the west wall (feet). */
export const MOM_SPOT = { x: 13.3, y: 11.2 }; // feet hang off the front edge of the seat

/** (drawn after the couch section she sits on) Mom sitting on the couch facing the fireplace (left), laptop open on her lap. */
export function drawMom(ctx: Ctx, x: number, y: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  const p = (px: number, py: number, w: number, h: number, c: string) => rect(ctx, x + px, y + py, w, h, c);
  // raised up onto the seat, facing west; only her top half from the stock sprite
  // (seen from the side we draw her one visible leg ourselves below)
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 12, y - 60, 24, 46);
  ctx.clip();
  drawCharacter(ctx, x, y - 6, "left", 0, MOM_PALETTE);
  ctx.restore();
  // one leg, seen from the side: thigh forward on the seat, shin down to the floor
  p(-7, -15, 9, 4, OUT); p(-6, -14, 8, 2, MOM_PALETTE.pants);
  p(-8, -12, 4, 9, OUT); p(-7, -12, 2, 8, MOM_PALETTE.pants);
  p(-9, -4, 5, 3, OUT); p(-8, -4, 4, 2, MOM_PALETTE.shoes);
  // laptop: base on her lap, lid tipped up with the screen facing her
  p(-8, -16, 7, 2, OUT); p(-7, -15, 5, 1, "#c9ced3");
  p(-9, -24, 2, 9, OUT); p(-8, -23, 1, 7, "#9aa1a8"); // lid seen edge-on
  // the screen itself glows (on the inside of the lid, facing her)
  const glow = Math.abs(Math.sin(t / 400)) > 0.5 ? "#bfe0ff" : "#9fd0ff";
  p(-7, -23, 1, 7, glow);
  // every 5 seconds: a little green fart cloud puffs out behind her (to the east)
  const k = (t % 5000) / 1300;
  if (k < 1) {
    for (const [dx, dy, r] of [[6, -14, 2], [9, -16, 3], [12, -13, 2], [10, -11, 2]]) {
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

/** Nick in the bath: just head and shoulders above a tub full of bubbles, with steam. */
export function drawNick(ctx: Ctx, x: number, y: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  // only draw him above the waterline
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 12, y - 60, 24, 45); // waterline at y - 15
  ctx.clip();
  drawCharacter(ctx, x, y - 5, "down", 0, NICK_PALETTE); // chest and up above the water
  ctx.restore();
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
