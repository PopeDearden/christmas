// The player: a fluffy golden doodle with a red Christmas collar + gold bell.
//
// Sprites are painted into a small pixel grid (curly fur ellipses with bumpy
// edges, 4-tone golden shading, curl highlights), auto-outlined, then cached
// per (direction, pose, tail-wag) on offscreen canvases. "left" mirrors "right".
import type { Direction } from "./types";

const W = 28;
const H = 24;
const FOOT_X = 14;
const FOOT_Y = 22;

const FUR = ["#fbe3ad", "#f1c27c", "#dfa05a", "#bd7b3c", "#93562a"]; // highlight..deep
const OUTLINE = "#4e2a17";
const NOSE = "#2a1a1e";
const EYE = "#1e1418";
const TONGUE = "#ef7f95";
const COLLAR = "#c62828";
const COLLAR_DK = "#8e1b1f";
const GOLD = "#f5c542";
const GOLD_DK = "#b9862a";
const SHADOW = "rgba(30,15,40,0.28)";

type Grid = (string | null)[][];

function grid(): Grid {
  return Array.from({ length: H }, () => Array<string | null>(W).fill(null));
}

function put(g: Grid, x: number, y: number, c: string) {
  if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c;
}

function rect(g: Grid, x: number, y: number, w: number, h: number, c: string) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c);
}

/** Curly fur ellipse: outlined ring, bumpy edge, light from the upper-left, curl flecks. */
function fur(g: Grid, cx: number, cy: number, rx: number, ry: number, tone = 0, ring = true) {
  const inside = (x: number, y: number, grow: number) => {
    const dx = (x + 0.5 - cx) / (rx + grow), dy = (y + 0.5 - cy) / (ry + grow);
    const a = Math.atan2(dy, dx);
    const bump = 1 + 0.13 * Math.sin(a * 7 + cx);
    return dx * dx + dy * dy <= bump * bump;
  };
  const x0 = Math.floor(cx - rx - 2), x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2), y1 = Math.ceil(cy + ry + 2);
  if (ring) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
    if (inside(x, y, 1) && !inside(x, y, 0)) put(g, x, y, OUTLINE);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inside(x, y, 0)) continue;
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    const s = -(nx * 0.55 + ny * 0.85);
    let t = s > 0.55 ? 0 : s > 0.05 ? 1 : s > -0.55 ? 2 : 3;
    // curly texture: little highlight / shadow flecks
    const k = (x * 7 + y * 13 + Math.floor(cx * 3)) % 11;
    if (k === 0 && t > 0) t--;
    else if (k === 5 && t < 3) t++;
    put(g, x, y, FUR[Math.min(4, t + tone)]);
  }
}

/** Legs: fluffy column with a lighter paw. */
function leg(g: Grid, x: number, top: number, bottom: number, tone: number) {
  rect(g, x - 1, top, 5, bottom - top + 1, OUTLINE);
  rect(g, x, top, 3, bottom - top, FUR[1 + tone]);
  rect(g, x + 2, top, 1, bottom - top, FUR[2 + tone]);
  rect(g, x, bottom - 1, 3, 1, FUR[tone]);
  put(g, x + 1, bottom - 1, FUR[1 + tone]);
  rect(g, x - 1, bottom, 5, 1, OUTLINE);
}

function drawSide(g: Grid, moving: boolean, f: number, wag: number) {
  const Y = moving && f % 2 === 1 ? -1 : 0;
  const a = moving ? [2, 0, -2, 0][f] : 0; // trot: diagonal pairs swing opposite
  const liftA = moving && f === 1 ? 2 : 0, liftB = moving && f === 3 ? 2 : 0;
  // tail plume (behind body)
  fur(g, 5 - (wag % 2), 8 + Y - (wag === 1 ? 1 : 0), 2.4, 3.2, 0);
  // far legs (darker)
  leg(g, 17 - a, 15 + Y, 21 - liftB, 1);
  leg(g, 6 + a, 15 + Y, 21 - liftA, 1);
  // body
  fur(g, 12.5, 13 + Y, 8, 4.4);
  // near legs
  leg(g, 19 + a, 15 + Y, 21 - liftA, 0);
  leg(g, 8 - a, 15 + Y, 21 - liftB, 0);
  // head + muzzle
  fur(g, 20.5, 7.5 + Y, 5, 4.8);
  fur(g, 24.5, 10 + Y, 2.6, 2.1, 0);
  put(g, 27, 9 + Y, NOSE); put(g, 26, 9 + Y, NOSE); put(g, 26, 8 + Y, OUTLINE);
  put(g, 25, 12 + Y, OUTLINE); put(g, 24, 12 + Y, OUTLINE);
  // eye
  put(g, 22, 6 + Y, EYE); put(g, 22, 7 + Y, EYE); put(g, 23, 6 + Y, "#ffffff");
  // floppy curly ear
  fur(g, 18.5, 9 + Y, 2.2, 3.6, 1);
  put(g, 18, 8 + Y, FUR[1]);
  // collar + bell
  rect(g, 17, 11 + Y, 4, 2, COLLAR); rect(g, 17, 12 + Y, 4, 1, COLLAR_DK);
  rect(g, 20, 13 + Y, 2, 2, GOLD); put(g, 21, 14 + Y, GOLD_DK); put(g, 20, 13 + Y, "#fff3b0");
  // top-knot curls
  put(g, 19, 3 + Y, FUR[0]); put(g, 21, 3 + Y, FUR[0]);
}

function drawFront(g: Grid, moving: boolean, f: number, wag: number) {
  const Y = moving && f % 2 === 1 ? -1 : 0;
  const liftL = moving && f === 1 ? 2 : 0, liftR = moving && f === 3 ? 2 : 0;
  // tail tip peeking out behind
  fur(g, 20 + (wag % 2 ? 1 : -1), 12 + Y, 1.8, 2.2, 0);
  // body / chest
  fur(g, 14, 14 + Y, 6, 4);
  leg(g, 9, 15 + Y, 21 - liftL, 0);
  leg(g, 16, 15 + Y, 21 - liftR, 0);
  put(g, 10, 20 - liftL, FUR[2]); put(g, 17, 20 - liftR, FUR[2]); // toes
  // head
  fur(g, 14, 7.5 + Y, 6, 5.2);
  // ears
  fur(g, 7.5, 9.5 + Y, 2.3, 4, 1);
  fur(g, 20.5, 9.5 + Y, 2.3, 4, 1);
  // muzzle
  fur(g, 14, 10.5 + Y, 3, 2, 0, false);
  rect(g, 13, 9 + Y, 2, 2, NOSE); put(g, 13, 9 + Y, "#5a4048");
  put(g, 12, 11 + Y, OUTLINE); put(g, 15, 11 + Y, OUTLINE); rect(g, 13, 12 + Y, 2, 1, OUTLINE);
  rect(g, 13, 13 + Y, 2, 1, TONGUE); put(g, 14, 13 + Y, "#c9566f");
  // eyes with shine
  rect(g, 10, 6 + Y, 2, 2, EYE); rect(g, 17, 6 + Y, 2, 2, EYE);
  put(g, 10, 6 + Y, "#ffffff"); put(g, 17, 6 + Y, "#ffffff");
  // collar + bell
  rect(g, 10, 14 + Y, 9, 1, COLLAR); rect(g, 10, 15 + Y, 9, 1, COLLAR_DK);
  rect(g, 13, 15 + Y, 3, 2, GOLD); put(g, 13, 15 + Y, "#fff3b0"); put(g, 14, 17 + Y, GOLD_DK);
  // top-knot curls
  put(g, 12, 3 + Y, FUR[0]); put(g, 15, 3 + Y, FUR[0]);
}

function drawBack(g: Grid, moving: boolean, f: number, wag: number) {
  const Y = moving && f % 2 === 1 ? -1 : 0;
  const liftL = moving && f === 1 ? 2 : 0, liftR = moving && f === 3 ? 2 : 0;
  leg(g, 9, 15 + Y, 21 - liftL, 0);
  leg(g, 16, 15 + Y, 21 - liftR, 0);
  fur(g, 14, 13.5 + Y, 6.5, 4.6);
  fur(g, 14, 7 + Y, 5.4, 4.6);
  fur(g, 8, 9 + Y, 2.2, 3.6, 1);
  fur(g, 20, 9 + Y, 2.2, 3.6, 1);
  // collar band across the neck
  rect(g, 10, 11 + Y, 8, 1, COLLAR); rect(g, 11, 12 + Y, 6, 1, COLLAR_DK);
  // wagging fluffy tail
  const tx = 14 + [-2, 0, 2, 0][wag];
  fur(g, tx, 12 + Y, 2.2, 3, 0);
  put(g, Math.round(tx) - 1, 11 + Y, FUR[0]);
}

function render(dir: "down" | "up" | "right", moving: boolean, f: number, wag: number): HTMLCanvasElement {
  const g = grid();
  if (dir === "right") drawSide(g, moving, f, wag);
  else if (dir === "down") drawFront(g, moving, f, wag);
  else drawBack(g, moving, f, wag);
  // close any open edges with an outline
  const out: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x]) continue;
    const n = (i: number, j: number) => g[j]?.[i] && g[j][i] !== OUTLINE;
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) out.push([x, y]);
  }
  for (const [x, y] of out) g[y][x] = OUTLINE;

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = SHADOW;
  const sw = dir === "right" ? 20 : 14;
  ctx.fillRect(FOOT_X - sw / 2 + 1, FOOT_Y - 1, sw - 2, 3);
  ctx.fillRect(FOOT_X - sw / 2, FOOT_Y, sw, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const col = g[y][x];
    if (!col) continue;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  }
  return c;
}

const cache = new Map<string, HTMLCanvasElement>();

function getSprite(dir: Direction, moving: boolean, f: number, wag: number): HTMLCanvasElement {
  const key = `${dir}|${moving ? f : "idle"}|${wag}`;
  let s = cache.get(key);
  if (s) return s;
  if (dir === "left") {
    s = document.createElement("canvas");
    s.width = W;
    s.height = H;
    const g = s.getContext("2d")!;
    g.scale(-1, 1);
    g.drawImage(getSprite("right", moving, f, wag), -W, 0);
  } else {
    s = render(dir, moving, f, wag);
  }
  cache.set(key, s);
  return s;
}

/**
 * Draw the doodle with paws centered at (x, y) in art pixels.
 * walkFrame: 0 when standing (tail wags gently over time); increases while walking.
 */
export function drawDoodle(
  ctx: CanvasRenderingContext2D, x: number, y: number, dir: Direction, walkFrame: number, stretch = 0,
) {
  const moving = walkFrame > 0;
  const f = ((Math.floor(walkFrame) % 4) + 4) % 4;
  const wag = moving ? f : Math.floor(performance.now() / 180) % 4;
  const sprite = getSprite(dir, moving, f, wag);
  const dx = Math.round(x) - FOOT_X, dy = Math.round(y) - FOOT_Y;
  if (!stretch || (dir !== "left" && dir !== "right")) {
    ctx.drawImage(sprite, dx, dy);
    return;
  }
  // a longer-bodied dog: split the side view at mid-body and repeat that column
  const mid = 13, half = Math.floor(stretch / 2);
  ctx.drawImage(sprite, 0, 0, mid, H, dx - half, dy, mid, H);
  for (let i = 0; i < stretch; i++) ctx.drawImage(sprite, mid, 0, 1, H, dx - half + mid + i, dy, 1, H);
  ctx.drawImage(sprite, mid, 0, W - mid, H, dx - half + mid + stretch, dy, W - mid, H);
}
