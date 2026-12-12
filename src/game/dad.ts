// Dad: stands in the office on the main floor and gives the dog bacon.
// (Things for him to say come later.)
import type { CharacterPalette } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

/** Short dark-brown hair, clear glasses, a beige hoodie and jeans. */
export const DAD_PALETTE: CharacterPalette = {
  skin: "#e8b896", hair: "#3a2a20", shirt: "#d6c4a4", pants: "#3e4a5e", shoes: "#5a4632",
  hairStyle: "bald", glasses: "#c9ccd0", // hair drawn below, traced from his photo
};

/** Standing beside the office desk, facing the room. */
export const DAD_SPOT = { x: 46.3, y: 33.4 };

/**
 * His hair, traced from the photo's hair region (head cut out with macOS Vision,
 * then classified per cell): full on top with a bit of forehead showing in the
 * middle, coming down the sides past his temples. [x, y, width] in sprite space.
 */
const HAIR: [number, number, number][] = [
  [8, 5, 5], [6, 6, 8], [5, 7, 5], [13, 7, 3], [4, 8, 3], [14, 8, 3],
  [4, 9, 2], [15, 9, 2], [4, 10, 2], [15, 10, 2], [4, 11, 2], [15, 11, 2], [4, 12, 1], [15, 12, 2],
];
const HAIR_C = ["#5a4434", "#3a2a20", "#24180f"]; // light, mid, shadow

/** Dad: the same drawn face as everyone (eyes, blush, little mouth) with his glasses and hair. */
export function drawDad(ctx: Ctx, x: number, y: number) {
  drawCharacter(ctx, x, y, "down", 0, DAD_PALETTE);
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32;
  const cells = new Set(HAIR.flatMap(([hx, hy, w]) => Array.from({ length: w }, (_, i) => `${hx + i},${hy}`)));
  const has = (cx: number, cy: number) => cells.has(`${cx},${cy}`);
  for (const key of cells) { // outline
    const [cx, cy] = key.split(",").map(Number);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) if (!has(cx + dx, cy + dy)) rect(ctx, ox + cx + dx, oy + cy + dy, 1, 1, OUT);
  }
  for (const key of cells) { // shaded like Garit's: lit on top, darker underneath
    const [cx, cy] = key.split(",").map(Number);
    const c = !has(cx, cy - 1) && cy <= 7 ? HAIR_C[0] : !has(cx, cy + 1) ? HAIR_C[2] : HAIR_C[1];
    rect(ctx, ox + cx, oy + cy, 1, 1, c);
  }
}
