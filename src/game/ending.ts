// The Pea Hunt ending: once every pea and every bacon treat is found, Tess senses something
// out back and runs to the backyard, where the whole family (Taylor & Michael too) is standing
// on the lawn, with Bigfoot standing out there. He turns to face the camera; everyone panics.
import type { CharacterPalette, Direction } from "./art/types";
import { type Ctx } from "./art/draw";
import { MOM_PALETTE, NICK_PALETTE } from "./family";
import { DAD_PALETTE } from "./dad";
import { BUBBA_PALETTE } from "./bubba";
import { GARIT_PALETTE } from "./garit";
import { drawSasquatch } from "./art/sasquatch";
import { drawCharacter } from "./art/character";

/** Where the dogs meet Taylor & Michael: just right of the kitchen table, in front of them (main floor feet). */
export const DOOR_SPOT = { x: 34.4, y: 11.2 };
/** Taylor and Michael come in and stand either side of the dog, facing us like a group photo. */
export const TAYLOR_SPOT = { x: 35.6, y: 8.9 };
export const MICHAEL_SPOT = { x: 33.2, y: 8.9 };

/** Christmas sweaters: Taylor in red with a white stripe, Michael in green with a red one. */
export const TAYLOR: CharacterPalette = {
  skin: "#efc2a4", hair: "#4a3020", shirt: "#c62828", pants: "#3e4a5e", shoes: "#2a2a2e",
  hairStyle: "short", sweaterPattern: "stripe", patternColor: "#f4f1ea",
};
export const MICHAEL: CharacterPalette = {
  skin: "#f1c8ac", hair: "#6b4a2e", shirt: "#2f7a45", pants: "#2a2e38", shoes: "#2a2a2e",
  hairStyle: "short", sweaterPattern: "stripe", patternColor: "#c62828",
};

const heads = new Map<string, HTMLImageElement>();

// ---- the backyard reveal (yard feet)
export const SCENE = {
  tess: { x: 60, y: 30 },
  phoebe: { x: 62.6, y: 30.8 },
  bigfootTo: { x: 72.5, y: 26.5 },
};
// They follow Tess out of the house (off the deck) one by one and gather in a loose huddle on the lawn.
// [where they end up, when they set off (ms into the scene), palette, head]
const YARD_FAMILY: [{ x: number; y: number }, number, CharacterPalette, string][] = [
  [{ x: 49.2, y: 25.4 }, 150, MOM_PALETTE, "/portraits/mom-head.png"],
  [{ x: 51.8, y: 24.4 }, 420, DAD_PALETTE, "/portraits/dad-head.png"],
  [{ x: 54.4, y: 25.9 }, 700, BUBBA_PALETTE, "/portraits/bubba-head.png"],
  [{ x: 46.9, y: 27.7 }, 280, GARIT_PALETTE, "/portraits/garit-head.png"],
  [{ x: 52.6, y: 27.6 }, 950, NICK_PALETTE, "/portraits/nick-head.png"],
  [{ x: 56.1, y: 28.3 }, 570, TAYLOR, "/portraits/taylor-head.png"],
  [{ x: 49.9, y: 29.5 }, 820, MICHAEL, "/portraits/michael-head.png"],
];
const DECK_EXIT = { x: 63.5, y: 43.5 }; // they come off the deck here
const FAMILY_SPEED = 12; // ft/s, rushing out after the dog
/** Phoebe races out of the house right behind Tess and pulls up beside her. */
export function phoebeAt(ms: number) {
  const dist = Math.hypot(SCENE.phoebe.x - DECK_EXIT.x, SCENE.phoebe.y - DECK_EXIT.y);
  const k = Math.max(0, Math.min(1, ms / ((dist / 14) * 1000)));
  const x = DECK_EXIT.x + (SCENE.phoebe.x - DECK_EXIT.x) * k, y = DECK_EXIT.y + (SCENE.phoebe.y - DECK_EXIT.y) * k;
  return { x, y, running: k < 1, walk: k * dist * 1.5, dir: (k < 1 ? "up" : "right") as Direction };
}
/** Where family member i is `ms` into the scene, and whether they're still walking. */
function familyAt(i: number, ms: number) {
  const [to, start] = YARD_FAMILY[i];
  const dist = Math.hypot(to.x - DECK_EXIT.x, to.y - DECK_EXIT.y);
  const k = Math.max(0, Math.min(1, (ms - start) / ((dist / FAMILY_SPEED) * 1000)));
  const x = DECK_EXIT.x + (to.x - DECK_EXIT.x) * k, y = DECK_EXIT.y + (to.y - DECK_EXIT.y) * k;
  // after Bigfoot's stare they panic: everyone runs around in frantic loops
  const panic = ms - (bigfootAt(ms).seenAt + 450);
  if (panic > 0) {
    const t = panic / 1000, ph = i * 1.9, ease = Math.min(1, t * 2);
    const px = x + ease * (3.2 * Math.sin(t * (4.1 + i * 0.37) + ph) + 1.6 * Math.sin(t * 9.3 + ph * 2));
    const py = y + ease * (2.2 * Math.cos(t * (3.6 + i * 0.29) + ph) + 0.9 * Math.cos(t * 7.7 + ph));
    const vx = Math.cos(t * (4.1 + i * 0.37) + ph), vy = -Math.sin(t * (3.6 + i * 0.29) + ph);
    const dir: Direction = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "left" : "right") : vy < 0 ? "up" : "down";
    return { x: px, y: py, out: true, walking: true, walk: panic / 60, dir };
  }
  const dir: Direction = k > 0 && k < 1 ? (Math.abs(to.x - DECK_EXIT.x) > Math.abs(to.y - DECK_EXIT.y) ? "left" : "up") : "right";
  return { x, y, out: ms >= start, walking: k > 0 && k < 1, walk: k * dist * 1.3, dir };
}
// Bigfoot is already out on the lawn when everyone arrives, lumbering along side-on, away from them.
// He stops as the family finishes gathering (~2.6 s), pauses... then turns and stares at the camera.
const BIGFOOT_TURNS = 3300;
const BIGFOOT_FROM_X = 82, BIGFOOT_STOPS = 2600; // already in sight, lumbering in from the shed side
export function bigfootAt(ms: number) {
  const k = Math.min(1, ms / BIGFOOT_STOPS);
  const x = BIGFOOT_FROM_X + (SCENE.bigfootTo.x - BIGFOOT_FROM_X) * k;
  return {
    x, y: SCENE.bigfootTo.y, walk: k < 1 ? (BIGFOOT_FROM_X - x) / 1.6 + 0.01 : 0,
    front: ms > BIGFOOT_TURNS, // he looks right at you
    seenAt: BIGFOOT_TURNS + 300, // and only once he's facing everyone do they all react
    seen: ms > BIGFOOT_TURNS + 300,
    endAt: BIGFOOT_TURNS + 2400, // "Merry Christmas" comes up during the panic
  };
}
/** The family hurrying out and huddling on the lawn, turned toward the shed; shocked "!" once he stares at them. */
export function yardSceneItems(ctx: Ctx, P: number, ms: number): { depth: number; draw: () => void }[] {
  const bf = bigfootAt(ms);
  const items: { depth: number; draw: () => void }[] = [];
  YARD_FAMILY.forEach(([, , pal, head], i) => {
    const f = familyAt(i, ms);
    if (!f.out) return;
    items.push({
      depth: f.y,
      draw: () => {
        const since = ms - bf.seenAt - i * 60; // a startled little hop, staggered through the group
        const hop = bf.seen && since > 0 && since < 260 ? 2 : 0;
        drawWithHead(ctx, f.x * P, f.y * P - hop, pal, head, f.dir, f.walking ? f.walk : 0);
        if (bf.seen) shock(ctx, f.x * P, f.y * P - 40 - hop);
      },
    });
  });
  items.push({
    depth: bf.y,
    draw: () => drawSasquatch(ctx, bf.x * P, bf.y * P, -1, bf.walk, ms, bf.front),
  });
  return items;
}
/** A little red "!" over someone's head. */
export function shock(ctx: Ctx, x: number, y: number) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = "#2a1c1c";
  ctx.fillRect(x - 2, y - 1, 5, 10);
  ctx.fillStyle = "#ff4a3a";
  ctx.fillRect(x - 1, y, 3, 5);
  ctx.fillRect(x - 1, y + 6, 3, 2);
}

/**
 * Stock body (turned to `dir`, walking on `walk`) with a pixel-art portrait head on top
 * (2x detail, drawn at half scale). The head always faces us, whichever way the body turns.
 */
export function drawWithHead(
  ctx: Ctx, x: number, y: number, pal: CharacterPalette, src: string, dir: Direction = "down", walk = 0,
) {
  let head = heads.get(src);
  if (!head && typeof Image !== "undefined") {
    head = new Image();
    head.src = src;
    heads.set(src, head);
  }
  if (!head || !head.complete || !head.width) {
    drawCharacter(ctx, x, y, dir, walk, pal);
    return;
  }
  const ox = Math.round(x) - 10, oy = Math.round(y) - 32;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox - 4, oy + 18, 28, 20); // body only
  ctx.clip();
  drawCharacter(ctx, x, y, dir, walk, pal);
  ctx.restore();
  ctx.drawImage(head, ox + 10 - head.width / 4, oy + 19 - head.height / 2, head.width / 2, head.height / 2);
}

/** Taylor and Michael just right of the kitchen table, facing us. */
export function drawVisitors(ctx: Ctx, P: number) {
  drawWithHead(ctx, TAYLOR_SPOT.x * P, TAYLOR_SPOT.y * P, TAYLOR, "/portraits/taylor-head.png");
  drawWithHead(ctx, MICHAEL_SPOT.x * P, MICHAEL_SPOT.y * P, MICHAEL, "/portraits/michael-head.png");
}

/** The whole family gathered in front of the kitchen table for the gift card (main floor feet). */
export const FAMILY_Y = 12.4;
const FAMILY: [number, CharacterPalette, string][] = [
  [21.6, MOM_PALETTE, "/portraits/mom-head.png"],
  [24.0, DAD_PALETTE, "/portraits/dad-head.png"],
  [26.4, BUBBA_PALETTE, "/portraits/bubba-head.png"],
  [28.8, GARIT_PALETTE, "/portraits/garit-head.png"],
  [31.2, NICK_PALETTE, "/portraits/nick-head.png"],
];
export function drawFamily(ctx: Ctx, P: number, t: number) {
  drawSasquatch(ctx, 19.0 * P, FAMILY_Y * P, 1, 0, t, true); // even the Sasquatch came in from the yard
  for (const [x, pal, head] of FAMILY) drawWithHead(ctx, x * P, FAMILY_Y * P, pal, head);
}

/** Grid path (0.5 ft cells) from (sx, sy) to (tx, ty) avoiding `blocked`; returns waypoints. */
export function findPath(
  sx: number, sy: number, tx: number, ty: number, w: number, h: number, blocked: (x: number, y: number) => boolean,
  thin = true,
): { x: number; y: number }[] {
  const C = 0.5, cols = Math.ceil(w / C), rows = Math.ceil(h / C);
  const idx = (cx: number, cy: number) => cy * cols + cx;
  const start = [Math.floor(sx / C), Math.floor(sy / C)], goal = [Math.floor(tx / C), Math.floor(ty / C)];
  const prev = new Int32Array(cols * rows).fill(-2);
  const q: number[] = [idx(start[0], start[1])];
  prev[q[0]] = -1;
  for (let head = 0; head < q.length; head++) {
    const cur = q[head], cx = cur % cols, cy = Math.floor(cur / cols);
    if (cx === goal[0] && cy === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = idx(nx, ny);
      if (prev[ni] !== -2) continue;
      if (blocked(nx * C + C / 2, ny * C + C / 2)) continue;
      if (dx && dy && (blocked(cx * C + C / 2 + dx * C, cy * C + C / 2) || blocked(cx * C + C / 2, cy * C + C / 2 + dy * C))) continue;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  const out: { x: number; y: number }[] = [];
  let cur = idx(goal[0], goal[1]);
  if (prev[cur] === -2) return [{ x: tx, y: ty }]; // unreachable: just head straight there
  while (cur !== -1) {
    out.push({ x: (cur % cols) * C + C / 2, y: Math.floor(cur / cols) * C + C / 2 });
    cur = prev[cur];
  }
  out.reverse();
  out[out.length - 1] = { x: tx, y: ty };
  return thin ? out.filter((_, i) => i % 2 === 0 || i === out.length - 1) : out; // thin the waypoints
}
