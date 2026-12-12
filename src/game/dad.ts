// Dad: stands in the office on the main floor and gives the dog bacon.
// (Things for him to say come later.)
import type { CharacterPalette } from "./art/types";
import { rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

/** Lavender gingham button-down, black half-rim glasses, dark brown side-parted hair. */
export const DAD_PALETTE: CharacterPalette = {
  skin: "#efc6a8", hair: "#3a2a20", shirt: "#b3a4dc", pants: "#3e4a5e", shoes: "#3a2418",
  hairStyle: "bald", sweaterPattern: "stripe", patternColor: "#e6e0f4", // hair, glasses, collar drawn below
};

/** Out on the backyard putting green (yard feet), putting toward the hole on his left. */
export const DAD_SPOT = { x: 48.2, y: 47.6 };
/** The putting green's hole, in yard feet. */
const HOLE = { x: 43.2, y: 47 };
const PUTT_MS = 3200; // one putt: line up, tap, roll, drop in, new ball

/**
 * His head: a pixel-art portrait at 2x detail (/portraits/dad-head.png), drawn at half scale.
 */
let head: HTMLImageElement | null = null;

/** Dad: the standard body (lavender gingham shirt, lanyard) with his traced cartoon head. */
export function drawDad(ctx: Ctx, x: number, y: number, t = 0) {
  if (!head && typeof Image !== "undefined") {
    head = new Image();
    head.src = "/portraits/dad-head.png";
  }
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32;
  // body only: the stock head would peek out around the portrait head
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox - 4, oy + 18, 28, 20);
  ctx.clip();
  drawCharacter(ctx, x, y, "down", 0, DAD_PALETTE);
  ctx.restore();
  // head sits on the shoulders, centered, its neck tucked into the collar
  if (head && head.complete && head.width) ctx.drawImage(head, ox + 10 - head.width / 4, oy + 19 - head.height / 2, head.width / 2, head.height / 2); // 2x detail
  const p = (px: number, py: number, w: number, h: number, c: string) => rect(ctx, ox + px, oy + py, w, h, c);
  // white shirt collar points and a black lanyard down the front
  p(7, 18, 2, 1, "#f4f1ea"); p(11, 18, 2, 1, "#f4f1ea");
  p(8, 19, 1, 3, "#111114"); p(11, 19, 1, 3, "#111114"); p(9, 22, 2, 1, "#111114");
  // putter swinging like a pendulum from his hands: rest, back-swing, tap through the
  // ball (it starts rolling at k = 0.2), hold the follow-through, ease back
  const k = (t % PUTT_MS) / PUTT_MS;
  const ease = (a: number) => a * a * (3 - 2 * a);
  const swing = k < 0.1 ? 0
    : k < 0.18 ? 4 * ease((k - 0.1) / 0.08) // back-swing (away from the hole)
    : k < 0.22 ? 4 - 7 * ease((k - 0.18) / 0.04) // quick stroke through the ball
    : k < 0.4 ? -3 // follow-through, held
    : k < 0.6 ? -3 + 3 * ease((k - 0.4) / 0.2) // back to address
    : 0;
  const hx = 3, hy = 24, headX = 1 + Math.round(swing), headY = 32;
  for (let i = 0; i <= 8; i++) { // shaft from the grip down to the club head
    const f2 = i / 8;
    p(Math.round(hx + (headX - hx) * f2), Math.round(hy + (headY - hy) * f2), 1, 1, "#9aa1a8");
  }
  p(hx, hy - 1, 1, 2, "#2a2a2e"); // grip in his hands
  p(headX - 1, headY, 3, 1, "#3a3d42"); // putter head
}

/** The golf ball: sits by his putter, rolls across the green and drops into the hole. */
export function drawGolfBall(ctx: Ctx, P: number, t: number) {
  const k = (t % PUTT_MS) / PUTT_MS;
  if (k > 0.85) return; // in the hole; a new ball appears next loop
  const startX = DAD_SPOT.x - 1.3, startY = DAD_SPOT.y;
  const r = k < 0.2 ? 0 : Math.min(1, (k - 0.2) / 0.6); // rolling after the tap
  const e = 1 - (1 - r) * (1 - r); // slows as it nears the hole
  const bx = Math.round((startX + (HOLE.x - startX) * e) * P), by = Math.round((startY + (HOLE.y - startY) * e) * P);
  rect(ctx, bx - 1, by, 3, 1, "rgba(30,60,20,0.35)");
  rect(ctx, bx - 1, by - 2, 3, 2, "#ffffff");
  rect(ctx, bx, by - 3, 1, 1, "#ffffff");
}
