// Garit: plays soccer in the backyard, kicking the ball into the goal over and
// over, says "Zero" / "Bull Ass" now and then, and gives the dog bacon if she
// comes over and barks. Positions in yard feet.
import type { CharacterPalette, Direction } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

export const GARIT_PALETTE: CharacterPalette = {
  skin: "#f1c6a8", hair: "#9a6b45", shirt: "#c62828", pants: "#1f6b3a", shoes: "#f4f4f2",
  hairStyle: "bald", sweaterPattern: "stripe", patternColor: "#2f8a4a", // hair drawn by drawGarit
};

/** His kicking spot, and where shots land in the net (the goal opens west). */
export const KICK_SPOT = { x: 86, y: 28.6 };
export const NET_SPOT = { x: 98.4, y: 28.6 };
/** How close the dog has to be for him to offer a treat. */
export const TREAT_RADIUS = 3.5;

const SAYINGS = ["Zero", "Bull Ass"];

type Phase = "aim" | "flying" | "inNet" | "fetch" | "dribble";

export type Garit = {
  x: number; y: number; dir: "left" | "right" | "down"; walk: number;
  ball: { x: number; y: number; z: number };
  phase: Phase; phaseAt: number;
  saying: string | null; sayUntil: number; nextSay: number;
  gaveBacon: boolean;
};

export const makeGarit = (): Garit => ({
  x: KICK_SPOT.x, y: KICK_SPOT.y, dir: "right", walk: 0,
  ball: { x: KICK_SPOT.x + 1, y: KICK_SPOT.y, z: 0 },
  phase: "aim", phaseAt: 0, saying: null, sayUntil: 0, nextSay: 2000, gaveBacon: false,
});

/**
 * Advance his soccer loop and random sayings. When the dog is close (`paused`),
 * he stops, turns to face her, and holds still until she leaves.
 */
export function updateGarit(g: Garit, dt: number, now: number, paused = false) {
  if (paused) {
    g.dir = "down";
    g.walk = 0;
    g.phaseAt += dt * 1000; // freeze the current move where it is
    return;
  }
  const since = now - g.phaseAt;
  const go = (p: Phase) => { g.phase = p; g.phaseAt = now; };
  const walkTo = (tx: number, ty: number, speed: number) => {
    const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
    if (d < 0.1) return true;
    const st = Math.min(d, speed * dt);
    g.x += (dx / d) * st;
    g.y += (dy / d) * st;
    g.dir = dx < 0 ? "left" : "right";
    g.walk += st * 0.9;
    return false;
  };
  if (g.phase === "aim") {
    g.walk = 0;
    g.dir = "right";
    if (since > 1100) go("flying"); // wind up, then boot it
  } else if (g.phase === "flying") {
    const k = Math.min(1, since / 650);
    g.ball.x = KICK_SPOT.x + 1 + (NET_SPOT.x - KICK_SPOT.x - 1) * k;
    g.ball.y = KICK_SPOT.y + Math.sin(k * 6) * 0.4;
    g.ball.z = Math.sin(k * Math.PI) * 2.2;
    g.walk = since < 200 ? 1 : 0; // kicking leg out
    if (k >= 1) go("inNet");
  } else if (g.phase === "inNet") {
    g.ball.z = 0;
    if (since > 900) go("fetch");
  } else if (g.phase === "fetch") {
    if (walkTo(NET_SPOT.x - 1.6, NET_SPOT.y, 4.5)) go("dribble");
  } else if (g.phase === "dribble") {
    const done = walkTo(KICK_SPOT.x, KICK_SPOT.y, 3.5);
    g.ball.x = g.x + (g.dir === "left" ? -0.9 : 0.9); // ball at his feet
    g.ball.y = g.y + 0.1;
    if (done) {
      g.ball.x = KICK_SPOT.x + 1;
      go("aim");
    }
  }
  // random sayings
  if (now > g.nextSay) {
    g.saying = SAYINGS[Math.floor(Math.random() * SAYINGS.length)];
    g.sayUntil = now + 1800;
    g.nextSay = now + 4000 + Math.random() * 4000;
  }
  if (g.saying && now > g.sayUntil) g.saying = null;
}

/** Black-and-white soccer ball with a shadow on the snow. */
export function drawBall(ctx: Ctx, x: number, y: number, z: number) {
  x = Math.round(x);
  y = Math.round(y);
  rect(ctx, x - 2, y, 5, 1, "rgba(40,30,20,0.25)");
  const by = y - 2 - Math.round(z * 8);
  rect(ctx, x - 2, by - 2, 5, 5, OUT);
  rect(ctx, x - 1, by - 3, 3, 7, OUT);
  rect(ctx, x - 1, by - 2, 3, 5, "#ffffff");
  rect(ctx, x - 2, by - 1, 5, 3, "#ffffff");
  rect(ctx, x, by - 1, 1, 2, "#1a1a1a"); // patch
  rect(ctx, x - 2, by + 1, 1, 1, "#1a1a1a");
  rect(ctx, x + 2, by - 2, 1, 1, "#1a1a1a");
}

/** A strip of wavy bacon lying on the ground. */
export function drawBacon(ctx: Ctx, x: number, y: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  rect(ctx, x - 6, y, 13, 2, "rgba(40,20,10,0.22)");
  const by = y - 4 + Math.round(Math.sin(t / 300) * 0.6);
  for (let i = 0; i < 12; i++) {
    const w = Math.round(Math.sin(i / 1.6) * 1.2);
    rect(ctx, x - 6 + i, by + w - 1, 1, 5, OUT);
    rect(ctx, x - 6 + i, by + w, 1, 1, "#a5341f");
    rect(ctx, x - 6 + i, by + w + 1, 1, 1, "#f2c9a0"); // fat streak
    rect(ctx, x - 6 + i, by + w + 2, 1, 1, "#b8432a");
  }
  if (Math.floor(t / 150) % 6 === 0) rect(ctx, x + 3, by - 3, 1, 1, "#ffffff"); // sizzle sparkle
}

/** White speech bubble with a tail pointing down at (cx, bottom). */
export function drawSpeechBubble(ctx: Ctx, cx: number, bottom: number, text: string) {
  ctx.font = "bold 7px monospace";
  const tw = Math.ceil(ctx.measureText(text).width);
  const w = tw + 8, h = 11;
  const x = Math.round(cx) - Math.round(w / 2), y = Math.round(bottom) - h - 4;
  rect(ctx, x - 1, y, w + 2, h, "#2a1c1c");
  rect(ctx, x, y - 1, w, h + 2, "#2a1c1c");
  rect(ctx, x, y, w, h, "#ffffff");
  const tx = Math.round(cx) - 2;
  rect(ctx, tx - 1, y + h, 5, 2, "#2a1c1c");
  rect(ctx, tx, y + h + 2, 3, 1, "#2a1c1c");
  rect(ctx, tx, y + h - 1, 3, 2, "#ffffff");
  ctx.fillStyle = "#3a2a1c";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(text, x + 4, y + 2);
  ctx.textBaseline = "alphabetic";
}

type Row = [number, number, number]; // [x, y, width] in sprite space (20×34, feet at 10,32)

// Pixel-art "Gen Z" hair in one flat color: a few squared-off tufts on top, a mass
// that puffs out wider than the head, then a jagged fringe with points on the forehead.
// Scaled straight from the reference grid (face 27 cells wide → his 12 px):
// hair ≈1.5× the face width and nearly as tall as the face.
const HAIR_FRONT: Row[] = [
  [6, -1, 2], [9, -1, 2], [13, -1, 2], // three squared-off tufts
  [5, 0, 11], [3, 1, 14], [2, 2, 16], [1, 3, 18], [0, 4, 20], [0, 5, 20],
  [0, 6, 7], [8, 6, 4], [13, 6, 7], // fringe with notches where the forehead peaks through
  [1, 7, 4], [6, 7, 2], [11, 7, 2], [15, 7, 4],
  [2, 8, 2], [16, 8, 2], // tucks in over the ears
];
const HAIR_SIDE: Row[] = [
  [6, -1, 2], [9, -1, 2], [13, -1, 2],
  [5, 0, 10], [3, 1, 13], [2, 2, 15], [1, 3, 16], [0, 4, 18], [0, 5, 18], [0, 6, 15], [1, 7, 9], [13, 7, 2],
  [2, 8, 6], [3, 9, 4], [3, 10, 3],
];
const HAIR_BACK: Row[] = [
  [6, -1, 2], [9, -1, 2], [13, -1, 2],
  [5, 0, 11], [3, 1, 14], [2, 2, 16], [1, 3, 18], [0, 4, 20], [0, 5, 20], [0, 6, 20], [1, 7, 18],
  [2, 8, 16], [3, 9, 14], [4, 10, 12],
];

/** Garit: the standard character sprite with his own flat, tufty Gen Z hair. */
export function drawGarit(ctx: Ctx, x: number, y: number, dir: Direction, walk: number) {
  drawCharacter(ctx, x, y, dir, walk, GARIT_PALETTE);
  const f = ((Math.floor(walk) % 4) + 4) % 4;
  const bob = walk > 0 && f % 2 === 1 ? -1 : 0;
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32 + bob;
  const flip = dir === "left";
  const rows = dir === "down" ? HAIR_FRONT : dir === "up" ? HAIR_BACK : HAIR_SIDE;
  const at = (rx: number, w: number) => ox + (flip ? 20 - rx - w : rx);
  for (const [rx, ry, w] of rows) { // dark outline around the whole shape
    rect(ctx, at(rx, w) - 1, oy + ry, w + 2, 1, OUT);
    rect(ctx, at(rx, w), oy + ry - 1, w, 3, OUT);
  }
  for (const [rx, ry, w] of rows) rect(ctx, at(rx, w), oy + ry, w, 1, GARIT_PALETTE.hair); // one flat color
}
