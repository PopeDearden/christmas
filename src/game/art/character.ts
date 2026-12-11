// Pixel character. Placeholder version.
import type { CharacterPalette, Direction } from "./types";

export const PLAYER_PALETTE: CharacterPalette = {
  skin: "#f2c9a0", hair: "#5a3825", shirt: "#c62828", pants: "#2e3b6e", shoes: "#2a1d14", hat: "#c62828",
};

/**
 * Draw a character standing with feet centered at (x, y) in art pixels.
 * walkFrame: 0 when standing still; increases while walking (one step per unit).
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  dir: Direction, walkFrame: number, palette: CharacterPalette,
) {
  void dir; void walkFrame;
  ctx.fillStyle = palette.shirt;
  ctx.fillRect(Math.round(x) - 4, Math.round(y) - 16, 8, 14);
  ctx.fillStyle = palette.skin;
  ctx.fillRect(Math.round(x) - 4, Math.round(y) - 24, 8, 8);
}
