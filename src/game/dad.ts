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

/** Standing beside the office desk, facing the room. */
export const DAD_SPOT = { x: 46.3, y: 33.4 };

/**
 * His head, traced from his photo: the outline comes from cutting the head out with
 * macOS Vision, hair vs. skin from the photo's own pixels, then flat cartoon colors
 * with the same drawn eyes, blush and little mouth as Garit, plus his black
 * half-rim glasses. Pre-rendered to /portraits/dad-head.png.
 */
let head: HTMLImageElement | null = null;

/** Dad: the standard body (lavender gingham shirt, lanyard) with his traced cartoon head. */
export function drawDad(ctx: Ctx, x: number, y: number) {
  if (!head && typeof Image !== "undefined") {
    head = new Image();
    head.src = "/portraits/dad-head.png";
  }
  drawCharacter(ctx, x, y, "down", 0, DAD_PALETTE);
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32;
  const p = (px: number, py: number, w: number, h: number, c: string) => rect(ctx, ox + px, oy + py, w, h, c);
  // white shirt collar points and a black lanyard down the front
  p(7, 18, 2, 1, "#f4f1ea"); p(11, 18, 2, 1, "#f4f1ea");
  p(8, 19, 1, 3, "#111114"); p(11, 19, 1, 3, "#111114"); p(9, 22, 2, 1, "#111114");
  // head sits on the shoulders, centered
  if (head && head.complete && head.width) ctx.drawImage(head, ox + 10 - Math.floor(head.width / 2), oy + 19 - head.height);
}
