// The player: a fluffy golden doodle with a red Christmas collar + gold bell.
//
// Drawn at 16 px/ft into a 56x48 pixel grid. Fur is built from ellipses with
// bumpy, curl-lobed edges; inside, a jittered grid of little curl clusters is
// each shaded as its own lit bump on top of the big form shading (6-tone
// golden ramp). Pieces are outlined as they're layered, then the silhouette is
// closed. Cached per (direction, pose, tail-wag); "left" mirrors "right".
import type { Direction } from "./types";

const W = 56;
const H = 48;
const FOOT_X = 28;
const FOOT_Y = 44;
const FRAMES = 6;

const FUR = ["#fff1cc", "#fbdca0", "#f0bd74", "#dc9c55", "#b9773a", "#8c5127"]; // highlight..deep
const OUTLINE = "#4e2a17";
const NOSE = ["#5e4650", "#2a1a1e", "#160d10"];
const EYE = "#1e1418";
const TONGUE = ["#f59bab", "#ea7088", "#c24f68"];
const COLLAR = ["#e85a4f", "#c62828", "#8e1b1f"];
const GOLD = ["#fff3b0", "#f5c542", "#d39a2c", "#9c6a1e"];
const SHADOW = "rgba(30,15,40,0.26)";

type Grid = (string | null)[][];

function grid(): Grid {
  return Array.from({ length: H }, () => Array<string | null>(W).fill(null));
}

function put(g: Grid, x: number, y: number, c: string) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c;
}

function rect(g: Grid, x: number, y: number, w: number, h: number, c: string) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c);
}

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Offset from the nearest curl center (jittered hex grid, ~4px cells). */
function curl(x: number, y: number): [number, number] {
  const S = 4;
  const row = Math.floor(y / S);
  let best: [number, number] = [9, 9], bd = 99;
  for (let j = row - 1; j <= row + 1; j++) {
    const off = j % 2 ? S / 2 : 0;
    const col = Math.floor((x - off) / S);
    for (let i = col - 1; i <= col + 1; i++) {
      const cx = i * S + off + S / 2 + (hash(i, j) - 0.5) * 1.6;
      const cy = j * S + S / 2 + (hash(j, i + 7) - 0.5) * 1.6;
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = [dx, dy]; }
    }
  }
  return best;
}

/** Curly fur ellipse: bumpy outlined edge, form shading from the upper left, curl clusters. */
function fur(g: Grid, cx: number, cy: number, rx: number, ry: number, tone = 0, ring = true) {
  const inside = (x: number, y: number, grow: number) => {
    const dx = (x + 0.5 - cx) / (rx + grow), dy = (y + 0.5 - cy) / (ry + grow);
    const a = Math.atan2(dy, dx);
    const lobes = Math.max(7, Math.round((rx + ry) * 1.3));
    const bump = 1 + (0.07 + 0.25 / (rx + ry)) * Math.sin(a * lobes + cx * 1.7);
    return dx * dx + dy * dy <= bump * bump;
  };
  const x0 = Math.floor(cx - rx - 3), x1 = Math.ceil(cx + rx + 3);
  const y0 = Math.floor(cy - ry - 3), y1 = Math.ceil(cy + ry + 3);
  if (ring) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
    if (inside(x, y, 1) && !inside(x, y, 0)) put(g, x, y, OUTLINE);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inside(x, y, 0)) continue;
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
    const s = -(nx * 0.55 + ny * 0.85);
    let t = s > 0.7 ? 0 : s > 0.25 ? 1 : s > -0.25 ? 2 : s > -0.7 ? 3 : 4;
    // each curl is a tiny lit bump; the gaps between curls fall into shadow
    const [dx, dy] = curl(x, y);
    const l = -(dx * 0.6 + dy * 0.8);
    const d2 = dx * dx + dy * dy;
    if (d2 > 4.2) t++;
    else if (l > 0.9) t--;
    else if (l < -0.9) t++;
    put(g, x, y, FUR[Math.max(0, Math.min(5, t + tone))]);
  }
}

/** Leg: fluffy column with a lighter, toe-split paw. */
function leg(g: Grid, x: number, top: number, bottom: number, tone: number) {
  rect(g, x - 1, top, 8, bottom - top + 1, OUTLINE);
  for (let y = top; y < bottom; y++) for (let i = 0; i < 6; i++) {
    let t = i === 0 ? 1 : i >= 4 ? 3 : 2;
    if (hash(x + i, y >> 1) > 0.78) t++;
    put(g, x + i, y, FUR[Math.min(5, t + tone)]);
  }
  // paw
  rect(g, x - 1, bottom - 3, 8, 1, OUTLINE);
  rect(g, x, bottom - 2, 6, 2, FUR[tone + 1]);
  put(g, x, bottom - 2, FUR[tone]); put(g, x + 1, bottom - 2, FUR[tone]);
  put(g, x + 2, bottom - 1, OUTLINE); put(g, x + 4, bottom - 1, OUTLINE); // toes
  rect(g, x - 1, bottom, 8, 1, OUTLINE);
  // fluffy cuff where the leg meets the body
  put(g, x - 1, top + 1, FUR[tone + 2]); put(g, x + 6, top + 2, FUR[tone + 3]);
}

/** Wagging plume: a curve of fur puffs from `base` toward `tip`. */
function tail(g: Grid, bx: number, by: number, tx: number, ty: number, r: number) {
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    // bow the plume upward
    const x = bx + (tx - bx) * k;
    const y = by + (ty - by) * k - Math.sin(k * Math.PI) * 2.5;
    fur(g, x, y, r * (0.75 + 0.35 * k), r * (0.8 + 0.3 * k), i === n ? 0 : 1);
  }
}

function eye(g: Grid, x: number, y: number) {
  rect(g, x, y, 3, 3, EYE);
  put(g, x, y, "#ffffff");
  put(g, x + 1, y, "#ffffff");
  put(g, x + 2, y + 2, "#4a2e22");
  rect(g, x - 1, y - 1, 5, 1, FUR[4]); // brow fluff shadow
}

function nose(g: Grid, x: number, y: number, w: number) {
  rect(g, x, y, w, 3, NOSE[1]);
  rect(g, x + 1, y + 3, w - 2, 1, NOSE[1]);
  put(g, x + 1, y, NOSE[0]); put(g, x + 2, y, "#ffffff");
  rect(g, x, y + 2, w, 1, NOSE[2]);
}

function bell(g: Grid, x: number, y: number) {
  rect(g, x, y, 4, 4, GOLD[1]);
  put(g, x, y, OUTLINE); put(g, x + 3, y, OUTLINE);
  put(g, x + 1, y, GOLD[0]); put(g, x, y + 1, GOLD[0]);
  rect(g, x + 3, y + 1, 1, 3, GOLD[2]); rect(g, x, y + 3, 4, 1, GOLD[2]);
  rect(g, x + 1, y + 2, 2, 1, GOLD[3]); // slit
  put(g, x + 3, y + 3, GOLD[3]);
  rect(g, x - 1, y + 1, 1, 3, OUTLINE); rect(g, x + 4, y + 1, 1, 3, OUTLINE); rect(g, x, y + 4, 4, 1, OUTLINE);
}

function collarBand(g: Grid, x: number, y: number, w: number) {
  rect(g, x, y - 1, w, 1, OUTLINE);
  rect(g, x, y, w, 1, COLLAR[0]);
  rect(g, x, y + 1, w, 1, COLLAR[1]);
  rect(g, x, y + 2, w, 1, COLLAR[2]);
  rect(g, x, y + 3, w, 1, OUTLINE);
  for (let i = 2; i < w; i += 5) put(g, x + i, y + 1, COLLAR[0]); // stitching
}

type Pose = { Y: number; a: number; liftA: number; liftB: number };

function pose(moving: boolean, f: number): Pose {
  const ph = (f / FRAMES) * Math.PI * 2;
  const s = moving ? Math.sin(ph) : 0;
  return {
    Y: moving && f % 3 === 1 ? -1 : 0,
    a: Math.round(s * 3), // trot: diagonal pairs swing opposite
    liftA: moving && s > 0.5 ? 2 : 0,
    liftB: moving && s < -0.5 ? 2 : 0,
  };
}

const WAG = [-4, -1, 3, 1]; // tail sway per wag step

function drawSide(g: Grid, p: Pose, wag: number) {
  const { Y, a, liftA, liftB } = p;
  // tail plume (behind body), swishing up and down
  tail(g, 13, 24 + Y, 6 + WAG[wag] * 0.4, 11 + Y + Math.abs(WAG[wag]) * 0.4, 3.4);
  // far legs (darker)
  leg(g, 34 - a, 29 + Y, 43 - liftB, 1);
  leg(g, 12 + a, 29 + Y, 43 - liftA, 1);
  // body
  fur(g, 25, 26 + Y, 16, 9);
  // near legs
  leg(g, 38 + a, 30 + Y, 43 - liftA, 0);
  leg(g, 16 - a, 30 + Y, 43 - liftB, 0);
  // chest fluff
  fur(g, 37, 27 + Y, 5, 5.5, 0);
  // head, top-knot + muzzle
  fur(g, 41, 15 + Y, 10, 9.6);
  fur(g, 40, 6.5 + Y, 6, 3.5, 0);
  fur(g, 49.5, 20 + Y, 5.4, 4.4, 0);
  nose(g, 52, 16 + Y, 4);
  // mouth + tongue
  rect(g, 48, 24 + Y, 4, 1, OUTLINE);
  rect(g, 49, 25 + Y, 2, 2, TONGUE[1]); put(g, 49, 25 + Y, TONGUE[0]);
  put(g, 49, 27 + Y, OUTLINE); put(g, 50, 27 + Y, OUTLINE); put(g, 51, 25 + Y, OUTLINE); put(g, 51, 26 + Y, OUTLINE);
  eye(g, 44, 12 + Y);
  // floppy curly ear
  fur(g, 36.5, 18 + Y, 4.6, 7.4, 1);
  // collar + bell
  collarBand(g, 33, 23 + Y, 10);
  bell(g, 40, 27 + Y);
}

function drawFront(g: Grid, p: Pose, wag: number) {
  const { Y, liftA, liftB } = p;
  // tail tip peeking out behind
  fur(g, 40 + WAG[wag] * 0.6, 22 + Y, 3.4, 4, 0);
  // body
  fur(g, 28, 29 + Y, 12, 8);
  leg(g, 18, 31 + Y, 43 - liftA, 0);
  leg(g, 32, 31 + Y, 43 - liftB, 0);
  // fluffy chest bib
  fur(g, 28, 30 + Y, 7, 6, 0);
  // ears behind the face
  fur(g, 15, 18 + Y, 4.8, 8.4, 1);
  fur(g, 41, 18 + Y, 4.8, 8.4, 1);
  // head + top-knot
  fur(g, 28, 15 + Y, 11.5, 10.2);
  fur(g, 28, 6 + Y, 6.5, 3.6, 0);
  // muzzle
  fur(g, 28, 21 + Y, 6.5, 4.4, 0);
  nose(g, 26, 17 + Y, 4);
  // mouth: little smile, tongue out
  put(g, 27, 21 + Y, OUTLINE); put(g, 28, 21 + Y, OUTLINE);
  put(g, 24, 22 + Y, OUTLINE); put(g, 25, 23 + Y, OUTLINE); rect(g, 26, 23 + Y, 4, 1, OUTLINE);
  put(g, 30, 23 + Y, OUTLINE); put(g, 31, 22 + Y, OUTLINE);
  rect(g, 27, 24 + Y, 3, 2, TONGUE[1]); put(g, 27, 24 + Y, TONGUE[0]); put(g, 28, 25 + Y, TONGUE[2]);
  rect(g, 27, 26 + Y, 3, 1, OUTLINE); put(g, 26, 24 + Y, OUTLINE); put(g, 26, 25 + Y, OUTLINE);
  put(g, 30, 24 + Y, OUTLINE); put(g, 30, 25 + Y, OUTLINE);
  // eyes with shine
  eye(g, 20, 12 + Y);
  eye(g, 33, 12 + Y);
  // collar + bell
  collarBand(g, 19, 27 + Y, 18);
  bell(g, 26, 31 + Y);
}

function drawBack(g: Grid, p: Pose, wag: number) {
  const { Y, liftA, liftB } = p;
  leg(g, 18, 31 + Y, 43 - liftA, 0);
  leg(g, 32, 31 + Y, 43 - liftB, 0);
  fur(g, 28, 28 + Y, 13, 9.2);
  // ears hang beside the head
  fur(g, 16, 18 + Y, 4.6, 8, 1);
  fur(g, 40, 18 + Y, 4.6, 8, 1);
  fur(g, 28, 14 + Y, 11, 9.4);
  fur(g, 28, 6 + Y, 6.5, 3.6, 0);
  // collar band across the back of the neck
  collarBand(g, 20, 23 + Y, 16);
  // plume tail curling up over the rump, swishing side to side
  const sway = WAG[wag];
  tail(g, 28, 34 + Y, 28 + sway * 1.6, 23 + Y, 3.8);
}

function render(dir: "down" | "up" | "right", moving: boolean, f: number, wag: number): HTMLCanvasElement {
  const g = grid();
  const p = pose(moving, f);
  if (dir === "right") drawSide(g, p, wag);
  else if (dir === "down") drawFront(g, p, wag);
  else drawBack(g, p, wag);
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
  const rx = dir === "right" ? 21 : 15;
  for (let y = -3; y <= 2; y++) {
    const hw = Math.round(rx * Math.sqrt(1 - (y / 3.4) ** 2));
    ctx.fillRect(FOOT_X - hw, FOOT_Y + y, hw * 2, 1);
  }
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
 * walkFrame: 0 when standing (tail wags gently over time); increases while
 * walking (one frame per unit, FRAMES frames per stride).
 */
export function drawDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, dir: Direction, walkFrame: number) {
  const moving = walkFrame > 0;
  const f = ((Math.floor(walkFrame) % FRAMES) + FRAMES) % FRAMES;
  const wag = moving ? Math.floor(walkFrame * 1.5) % 4 : Math.floor(performance.now() / 160) % 4;
  ctx.drawImage(getSprite(dir, moving, f, wag), Math.round(x) - FOOT_X, Math.round(y) - FOOT_Y);
}
