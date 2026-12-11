// A big friendly Sasquatch in a Santa hat, wandering the garage. Decorative only.
import { rect, type Ctx } from "./draw";

const OUTLINE = "#241510";
const FUR = ["#9a6a44", "#7d5233", "#633f26", "#4a2d1a"]; // light -> dark
const SKIN = ["#c9a07a", "#a8805c"];
const HAT = ["#e0383b", "#b8262a"];
const WHITE = "#f4f1ea";

/** Draws him standing with feet centered at (x, y). facing: 1 = right, -1 = left. */
export function drawSasquatch(ctx: Ctx, x: number, y: number, facing: 1 | -1, walkFrame: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  const moving = walkFrame > 0;
  // Patterson-film lumber: long slow strides, heavy bob at each footfall,
  // hunched forward, arms swinging wide opposite the legs.
  const phase = walkFrame * Math.PI;
  const stride = moving ? Math.sin(phase) : 0;
  const swing = Math.round(stride * 4); // legs
  const armSwing = -Math.round(stride * 5); // arms go opposite
  const bob = moving ? -Math.round(Math.abs(Math.cos(phase)) * 2) : 0; // up mid-stride, down on each step
  const lean = moving ? 2 : 0; // hunch forward while walking
  // every so often he glances back at the camera, like the famous film
  const glance = moving && (t % 7000) < 1400;

  ctx.save();
  ctx.translate(x, y);
  if (facing === -1) ctx.scale(-1, 1);
  const r = (rx: number, ry: number, w: number, h: number, c: string) => rect(ctx, rx, ry, w, h, c);

  // shadow
  r(-9, -1, 18, 3, "rgba(30,20,10,0.25)");

  const top = -46 + bob;
  // legs (back one darker), big feet
  r(-6 - swing, top + 32, 6, 13 - bob, OUTLINE);
  r(-5 - swing, top + 33, 4, 11 - bob, FUR[2]);
  r(-7 - swing, -3, 8, 3, OUTLINE);
  r(-6 - swing, -2, 6, 1, SKIN[1]);
  r(1 + swing, top + 32, 6, 13 - bob, OUTLINE);
  r(2 + swing, top + 33, 4, 11 - bob, FUR[1]);
  r(1 + swing, -3, 8, 3, OUTLINE);
  r(2 + swing, -2, 6, 1, SKIN[0]);

  // upper body leans forward
  ctx.save();
  ctx.translate(lean, 0);
  // back arm (behind body), swinging opposite the front arm
  const backArm = -armSwing;
  r(-11 + backArm, top + 16, 5, 19, OUTLINE);
  r(-10 + backArm, top + 17, 3, 17, FUR[2]);
  r(-11 + backArm, top + 34, 5, 3, OUTLINE);
  r(-10 + backArm, top + 34, 3, 2, SKIN[1]);

  // shaggy body
  r(-9, top + 12, 18, 23, OUTLINE);
  r(-8, top + 13, 16, 21, FUR[1]);
  r(-8, top + 13, 3, 21, FUR[0]);
  r(5, top + 13, 3, 21, FUR[2]);
  // shaggy fur tufts along the edges and belly
  for (let i = 0; i < 6; i++) {
    r(-9, top + 15 + i * 3, 1, 2, FUR[0]);
    r(8, top + 16 + i * 3, 1, 2, FUR[3]);
    r(-4 + (i % 3) * 3, top + 20 + Math.floor(i / 3) * 6, 1, 3, FUR[2]);
  }
  r(-9 + 1, top + 34, 2, 2, FUR[1]);
  r(3, top + 34, 3, 2, FUR[1]);
  // chest patch
  r(-3, top + 15, 8, 6, SKIN[1]);
  r(-2, top + 15, 6, 1, SKIN[0]);

  // long arms hang low, past the hips
  r(6 + armSwing, top + 15, 5, 20, OUTLINE);
  r(7 + armSwing, top + 16, 3, 18, FUR[0]);
  r(6 + armSwing, top + 34, 5, 3, OUTLINE);
  r(7 + armSwing, top + 34, 3, 2, SKIN[0]);

  // head with brow ridge and face
  r(-6, top + 2, 13, 12, OUTLINE);
  r(-5, top + 3, 11, 10, FUR[1]);
  r(-5, top + 3, 2, 10, FUR[0]);
  if (glance) {
    // face turned toward us
    r(-3, top + 6, 8, 6, OUTLINE);
    r(-2, top + 7, 6, 5, SKIN[0]);
    r(-2, top + 7, 6, 1, FUR[2]); // brow
    r(-1, top + 8, 1, 1, "#1a0f0a");
    r(2, top + 8, 1, 1, "#1a0f0a");
    r(0, top + 9, 2, 1, SKIN[1]); // nose
    r(-1, top + 11, 4, 1, "#5a3020");
  } else {
    r(0, top + 6, 6, 6, OUTLINE);
    r(1, top + 7, 5, 5, SKIN[0]);
    r(1, top + 7, 5, 1, FUR[2]); // brow
    r(3, top + 8, 1, 1, "#1a0f0a"); // eye
    r(5, top + 8, 1, 1, "#1a0f0a");
    r(5, top + 10, 2, 1, SKIN[1]); // nose
    r(2, top + 11, 3, 1, "#5a3020"); // grin
  }

  // Santa hat flopping backwards, with a bouncing pompom
  const flop = Math.round(Math.sin(t / 300) * 1);
  r(-7, top + 1, 15, 3, OUTLINE);
  r(-6, top + 2, 13, 2, WHITE);
  r(-5, top - 3, 11, 4, OUTLINE);
  r(-4, top - 2, 9, 3, HAT[0]);
  r(-7, top - 5, 8, 3, OUTLINE);
  r(-6, top - 4, 6, 2, HAT[1]);
  r(-10, top - 4 + flop, 4, 4, OUTLINE);
  r(-9, top - 3 + flop, 2, 2, WHITE);

  ctx.restore();
  ctx.restore();
}
