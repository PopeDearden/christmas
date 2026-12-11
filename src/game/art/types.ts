// Shared drawing contract between the game loop and the art modules.
//
// All art draws in "art pixel" space: 1 foot = PX_PER_FOOT art pixels, and
// (0,0) is the top-left corner of the house. The game loop sets up the canvas
// transform (camera + integer zoom, smoothing off) before calling any of these,
// so art code just draws with plain fillRect etc. at art-pixel coordinates.

export const PX_PER_FOOT = 8;

export type Direction = "up" | "down" | "left" | "right";

export type CharacterPalette = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
  /** Optional hat color; omit for no hat. */
  hat?: string;
};
