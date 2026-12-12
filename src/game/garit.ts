// Garit: plays soccer in the backyard, kicking the ball into the goal over and
// over, says "Zero" / "Bull Ass" now and then, and gives the dog bacon if she
// comes over and barks. Positions in yard feet.
import type { CharacterPalette, Direction } from "./art/types";
import { OUT, rect, type Ctx } from "./art/draw";
import { drawCharacter } from "./art/character";

export const GARIT_PALETTE: CharacterPalette = {
  skin: "#f1c6a8", hair: "#9a6b45", shirt: "#c62828", pants: "#1f6b3a", shoes: "#f4f4f2",
  hairStyle: "bald", sweaterPattern: "stripe", patternColor: "#2f8a4a", // head drawn custom below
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

// ------------------------------------------------------------ Garit's own head

const SKIN = "#f3c4a8", SKIN_SH = "#e2a88a", SKIN_OUT = "#9a5a44";
const HAIR = ["#d8a868", "#b98650", "#946238", "#6e4526"]; // golden tips -> dark roots
const CHEEK = "#ee9a8e", FRECKLE = "#c47a5c", BROW = "#7a5030", EYE_C = "#2a1a22";

/** One row of pixels, [x, y, width] in sprite space (20×34, feet at (10, 32)). */
type Row = [number, number, number];

/** Big fluffy mop: lumpy curls along the top, golden on top and darker toward the roots. */
const MOP_FRONT: Row[] = [
  [6, 1, 3], [10, 1, 3], [13, 2, 2],
  [4, 2, 12], [3, 3, 14], [2, 4, 16], [2, 5, 16], [2, 6, 16], [2, 7, 16], [2, 8, 16], [2, 9, 4], [14, 9, 4],
  [2, 10, 2], [16, 10, 2],
];
const MOP_SIDE: Row[] = [
  [5, 1, 3], [9, 1, 3], [12, 2, 2],
  [4, 2, 11], [3, 3, 13], [2, 4, 14], [2, 5, 15], [2, 6, 15], [2, 7, 14], [2, 8, 9], [2, 9, 7], [2, 10, 6],
  [2, 11, 5], [3, 12, 4], [3, 13, 3],
];
const MOP_BACK: Row[] = [
  [5, 1, 3], [9, 1, 3], [12, 2, 2], [4, 2, 12], [3, 3, 14],
  ...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((y): Row => [2, y, 16]),
  [3, 16, 14],
];
/** Fuller, rounder face than the stock sprite. */
const FACE: Row[] = [
  [5, 7, 10], [4, 8, 12], [3, 9, 14], [3, 10, 14], [3, 11, 14], [3, 12, 14], [3, 13, 14], [3, 14, 14],
  [3, 15, 14], [4, 16, 12], [5, 17, 10], [7, 18, 6],
];

function fill(ctx: Ctx, ox: number, oy: number, rows: Row[], col: string, flip: boolean) {
  for (const [x, y, w] of rows) rect(ctx, ox + (flip ? 20 - x - w : x), oy + y, w, 1, col);
}
function outline(ctx: Ctx, ox: number, oy: number, rows: Row[], col: string, flip: boolean) {
  for (const [x, y, w] of rows) {
    const xx = flip ? 20 - x - w : x;
    rect(ctx, ox + xx - 1, oy + y, w + 2, 1, col);
    rect(ctx, ox + xx, oy + y - 1, w, 3, col);
  }
}
/** Shade a mop: golden highlights near the top, darker roots below, a few curl spirals. */
function shadeMop(ctx: Ctx, ox: number, oy: number, rows: Row[], flip: boolean) {
  for (const [x, y, w] of rows) {
    const xx = flip ? 20 - x - w : x;
    const c = y <= 3 ? HAIR[0] : y <= 6 ? HAIR[1] : y <= 9 ? HAIR[2] : HAIR[3];
    rect(ctx, ox + xx, oy + y, w, 1, c);
    for (let i = (y * 3) % 4; i < w; i += 4) rect(ctx, ox + xx + i, oy + y, 1, 1, y <= 5 ? "#ecc488" : HAIR[3]); // curls
  }
}

/** Garit: stock body with his own head (round face, squinty smile, freckles, big curly mop). */
export function drawGarit(ctx: Ctx, x: number, y: number, dir: Direction, walk: number) {
  drawCharacter(ctx, x, y, dir, walk, GARIT_PALETTE);
  const f = ((Math.floor(walk) % 4) + 4) % 4;
  const bob = walk > 0 && f % 2 === 1 ? -1 : 0;
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32 + bob;
  if (dir === "down") {
    outline(ctx, ox, oy, FACE, SKIN_OUT, false);
    rect(ctx, ox + 1, oy + 11, 2, 4, SKIN_OUT); rect(ctx, ox + 17, oy + 11, 2, 4, SKIN_OUT); // ears
    rect(ctx, ox + 2, oy + 12, 1, 2, SKIN); rect(ctx, ox + 17, oy + 12, 1, 2, SKIN);
    fill(ctx, ox, oy, FACE, SKIN, false);
    fill(ctx, ox, oy, [[4, 16, 12], [5, 17, 10]], SKIN_SH, false); // jaw shading
    // squinty smiling eyes under soft brows
    rect(ctx, ox + 5, oy + 11, 3, 1, BROW); rect(ctx, ox + 12, oy + 11, 3, 1, BROW);
    rect(ctx, ox + 5, oy + 13, 3, 1, EYE_C); rect(ctx, ox + 12, oy + 13, 3, 1, EYE_C);
    rect(ctx, ox + 6, oy + 12, 1, 1, EYE_C); rect(ctx, ox + 13, oy + 12, 1, 1, EYE_C);
    // nose, pink cheeks, freckles
    rect(ctx, ox + 9, oy + 14, 2, 1, SKIN_SH); rect(ctx, ox + 10, oy + 13, 1, 1, SKIN_SH);
    rect(ctx, ox + 4, oy + 14, 3, 2, CHEEK); rect(ctx, ox + 13, oy + 14, 3, 2, CHEEK);
    for (const [fx, fy] of [[5, 14], [7, 14], [6, 15], [8, 13], [12, 13], [13, 15], [14, 14], [12, 15]]) {
      rect(ctx, ox + fx, oy + fy, 1, 1, FRECKLE);
    }
    // closed-mouth smirk, higher on his right
    rect(ctx, ox + 7, oy + 16, 5, 1, "#a8564a"); rect(ctx, ox + 12, oy + 15, 1, 1, "#a8564a");
    // the mop, with a few curls tumbling over the forehead
    outline(ctx, ox, oy, MOP_FRONT, OUT, false);
    shadeMop(ctx, ox, oy, MOP_FRONT, false);
    rect(ctx, ox + 6, oy + 9, 2, 2, HAIR[2]); rect(ctx, ox + 10, oy + 9, 3, 1, HAIR[2]); rect(ctx, ox + 11, oy + 10, 1, 1, HAIR[3]);
  } else if (dir === "up") {
    outline(ctx, ox, oy, MOP_BACK, OUT, false);
    shadeMop(ctx, ox, oy, MOP_BACK, false);
  } else {
    // side view (sprite faces right; mirror for left): mop over the top and back of the head
    const flip = dir === "left";
    outline(ctx, ox, oy, MOP_SIDE, OUT, flip);
    shadeMop(ctx, ox, oy, MOP_SIDE, flip);
    const fx = (x0: number) => ox + (flip ? 19 - x0 : x0);
    rect(ctx, fx(13), oy + 13, 1, 1, CHEEK); rect(ctx, fx(14), oy + 14, 1, 1, CHEEK);
    rect(ctx, fx(12), oy + 13, 1, 1, FRECKLE); rect(ctx, fx(14), oy + 13, 1, 1, FRECKLE);
  }
}
