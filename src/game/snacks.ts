// Snack Thief: the Christmas snacks Tess sneaks, and their pixel art. Positions in feet.
import { OUT, rect, type Ctx } from "./art/draw";
import type { PeaLevel } from "./peas";

export type SnackKind = "cookies" | "candyCane" | "gingerbread" | "ham" | "fudge" | "milkCookies";

export const SNACK_LIVES = 3;

/** Snack Thief levels 1–5, plus secret level 6 (Lights Out, unlocked by beating level 5): names for the picker, and lives (just 1 from level 5 on). */
export const SNACK_LEVELS = [
  { name: "Easy", lives: 3, warn: "" },
  { name: "Normal", lives: 3, warn: "" },
  { name: "Tricky", lives: 3, warn: "They can grab you on the furniture!" },
  { name: "Hard", lives: 2, warn: "They can grab you on the furniture, and they're faster!" },
  { name: "Santa's Nightmare", lives: 1, warn: "Only ONE life! Furniture grabs, plus a burst of speed when they spot you!" },
  // secret: unlocked by beating level 5
  { name: "Lights Out", lives: 1, warn: "The lights are out! Stay out of their flashlight beams. One life." },
];

/**
 * Fifteen in all: six on the main floor, three on each other level. z is how
 * high it sits (feet); above 0 = jump up onto the furniture to reach it.
 */
export const SNACK_SPOTS: { level: PeaLevel; x: number; y: number; z?: number; kind: SnackKind }[] = [
  // main floor: kitchen island, sink counter, dining table, couch, by the tree, garage
  { level: "main", x: 40.2, y: 7.2, z: 1, kind: "cookies" },
  { level: "main", x: 25, y: 7.4, z: 0.9, kind: "gingerbread" },
  { level: "main", x: 10.1, y: 33, z: 1.4, kind: "milkCookies" }, // up on the Kia's roof in the garage: a big jump
  // upstairs: master bed, loft coffee table, middle bedroom floor
  { level: "upstairs", x: 64, y: 7.8, z: 1.2, kind: "gingerbread" },
  { level: "upstairs", x: 54.8, y: 31.1, z: 0.7, kind: "milkCookies" },
  { level: "upstairs", x: 24, y: 27, kind: "candyCane" },
  // basement: granite peninsula, the rug by the sectional, on the treadmill
  { level: "basement", x: 40.6, y: 11, z: 1.1, kind: "fudge" },
  { level: "basement", x: 63, y: 10, kind: "cookies" },
  { level: "basement", x: 51.5, y: 32.9, z: 0.9, kind: "ham" },
  // backyard: patio table, beside the smoker, out by the snowman
  { level: "yard", x: 59.1, y: 45.1, z: 1, kind: "cookies" },
  { level: "yard", x: 101.7, y: 28, kind: "ham" }, // dead-end alley between the soccer goal and the shed
  { level: "yard", x: 13.3, y: 44, kind: "candyCane" }, // narrow lane between the garden beds
];

const plate = (ctx: Ctx, x: number, y: number) => {
  rect(ctx, x - 5, y - 3, 10, 3, OUT);
  rect(ctx, x - 4, y - 3, 8, 2, "#f4f4f0");
  rect(ctx, x - 3, y - 2, 6, 1, "#d6dde4");
};

const cookie = (ctx: Ctx, x: number, y: number) => {
  rect(ctx, x - 2, y - 3, 4, 3, OUT);
  rect(ctx, x - 1, y - 3, 2, 3, "#d9a35a");
  rect(ctx, x - 2, y - 2, 4, 1, "#d9a35a");
  rect(ctx, x - 1, y - 2, 1, 1, "#4a2a16"); // chip
};

/** One snack sitting at (x, y) in art pixels (its base), bobbing gently with a twinkle. */
export function drawSnack(ctx: Ctx, x: number, y: number, t: number, kind: SnackKind, phase = 0) {
  x = Math.round(x);
  y = Math.round(y);
  // hops in place with a pulsing golden glow underneath, so they read as pickups
  const hop = Math.abs(Math.sin(t / 280 + phase));
  const glow = 0.25 + 0.2 * Math.sin(t / 200 + phase);
  rect(ctx, x - 6, y - 2, 12, 3, `rgba(255,214,90,${glow.toFixed(2)})`);
  rect(ctx, x - 4 + Math.round(hop), y - 1, 8 - Math.round(hop) * 2, 2, "rgba(40,25,10,0.22)"); // shadow shrinks as it hops
  const b = y - 3 - Math.round(hop * 3); // bounce base
  switch (kind) {
    case "cookies":
      plate(ctx, x, b);
      cookie(ctx, x - 2, b - 2);
      cookie(ctx, x + 2, b - 2);
      cookie(ctx, x, b - 4);
      break;
    case "milkCookies":
      plate(ctx, x + 1, b);
      cookie(ctx, x + 2, b - 2);
      rect(ctx, x - 5, b - 9, 5, 9, OUT); // glass of milk
      rect(ctx, x - 4, b - 8, 3, 7, "#ffffff");
      rect(ctx, x - 4, b - 8, 3, 1, "#cfe3ee");
      break;
    case "candyCane":
      rect(ctx, x - 1, b - 9, 3, 10, OUT);
      rect(ctx, x - 3, b - 10, 5, 3, OUT);
      rect(ctx, x - 3, b - 8, 3, 3, OUT);
      for (let i = 0; i < 8; i++) rect(ctx, x, b - 8 + i, 1, 1, i % 3 === 0 ? "#d32f2f" : "#ffffff");
      rect(ctx, x - 2, b - 9, 2, 1, "#d32f2f");
      rect(ctx, x - 2, b - 8, 1, 2, "#ffffff");
      break;
    case "gingerbread": {
      const G = "#b5672c";
      rect(ctx, x - 2, b - 10, 4, 4, OUT);
      rect(ctx, x - 4, b - 7, 8, 3, OUT);
      rect(ctx, x - 3, b - 5, 6, 5, OUT);
      rect(ctx, x - 1, b - 9, 2, 2, G); // head
      rect(ctx, x - 3, b - 6, 6, 1, G); // arms
      rect(ctx, x - 2, b - 5, 4, 3, G); // body
      rect(ctx, x - 2, b - 2, 1, 1, G); // legs
      rect(ctx, x + 1, b - 2, 1, 1, G);
      rect(ctx, x, b - 5, 1, 1, "#ffffff"); // icing buttons
      rect(ctx, x - 1, b - 3, 1, 1, "#d32f2f");
      break;
    }
    case "ham":
      plate(ctx, x, b);
      rect(ctx, x - 4, b - 6, 8, 4, OUT);
      rect(ctx, x - 3, b - 5, 6, 2, "#e88a92");
      rect(ctx, x - 3, b - 5, 6, 1, "#f4b0b6");
      rect(ctx, x + 2, b - 4, 1, 1, "#f8e8d8"); // fat
      break;
    case "fudge":
      plate(ctx, x, b);
      rect(ctx, x - 4, b - 6, 4, 4, OUT);
      rect(ctx, x, b - 7, 4, 5, OUT);
      rect(ctx, x - 3, b - 5, 2, 2, "#5a3420");
      rect(ctx, x + 1, b - 6, 2, 3, "#6b4028");
      rect(ctx, x + 1, b - 6, 2, 1, "#8a5838");
      break;
  }
  // twinkle, like the peas
  const tw = Math.floor(t / 110 + phase * 3) % 6;
  if (tw < 2) {
    const sx = x - 3 + tw * 5, sy = b - 9 + tw * 2;
    rect(ctx, sx, sy - 1, 1, 3, "#ffffff");
    rect(ctx, sx - 1, sy, 3, 1, "#ffffff");
  }
}
