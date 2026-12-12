// Backyard in winter, traced from the user's aerial photo turned 180° so it
// matches the floor plans (house along the bottom, yard stretching north).
// Scale: the house is 48 ft wide ≈ 322 photo px, so ≈ 6.7 px per foot.
// Yard coordinates: the house's back wall sits at Y = 50 and its west wall at
// X = 34 (yard x = main-floor x + 34).
//
// The bump-out roof in the photo is the deck (with stairs down its east side);
// the walk-out basement door is under the deck, entered from its north side. Lawn → snow, gravel strips along the
// angled fences, raised garden beds by the west fence, shed + goal in the far corner.
import type { Solid } from "./houseMap";
import { OUT, hash, px, rect, rng, type Ctx } from "./art/draw";
import { pine, snowField, snowman } from "./art/tiles";
import { drawSnow } from "./art/decor";

export const YARD_WIDTH = 117;
export const YARD_DEPTH = 64;

const HOUSE = { x: 34, y: 50, w: 47.8, h: 14 };
export const DECK = { x: 52.7, y: 40.3, w: 19.4, h: 9.7 };
const DECK_STAIRS = { x: 72.1, y: 40.5, w: 3.9, h: 4.4 };
/** Square hot tub on the ground beside the deck, between the deck stairs and the house. */
const HOT_TUB = { x: 72.6, y: 45.3, w: 5, h: 4.5 };
const GREEN = { x: 38.2, y: 44, w: 14.3, h: 6 };

/** Back through the sliding doors (deck's south edge). */
export const YARD_TO_MAIN = { x: 61, y: 49.1, w: 7.5, h: 0.9 };
/** The walk-out basement door is under the deck: walk up to the deck's north side from the lawn. */
export const YARD_TO_BASEMENT = { x: 59.4, y: 39.2, w: 4.6, h: 0.75 };
export const ARRIVE_FROM_MAIN = { x: 64.7, y: 48.3 };
export const ARRIVE_FROM_BASEMENT = { x: 61.7, y: 38.2 };
/** Where the little fox darts around: the back of the yard, by the back fence. */
export const FOX_AREA = { x1: 46, x2: 92, y1: 4.5, y2: 12 };
/** Where the Sasquatch wanders: the open lawn. */
export const SQUATCH_AREA = { x1: 44, x2: 90, y1: 10, y2: 34 };

/** Fence line, traced from the photo (clockwise from the south-west corner). */
const FENCE: [number, number][] = [
  [8.4, 64], [1.2, 44], [46, 1.2], [113.1, 1.2], [115.4, 35.1], [101.2, 63.4], [101, 64],
];
/** Edge of the lawn (now snow); between it and the fence is gravel. */
const LAWN: [number, number][] = [
  [34, 50], [34, 49.7], [38.2, 44.8], [28, 44], [22, 35.1], [26.5, 21.6], [40, 9.7], [51, 5.2], [58, 4.3],
  [86, 4.3], [90.6, 8], [92.2, 12.7], [97.4, 21.6], [100.4, 33.6], [99.7, 41], [97.4, 48.5], [93.7, 53],
  [84.8, 49.7], [81.8, 50],
];

const thing = (
  label: string, x: number, y: number, w: number, h: number, color: string, height: number, art?: string,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label, art });

/** A fence run between two points: one drawn piece + hidden collision squares along it. */
function fenceRun(x1: number, y1: number, x2: number, y2: number): Solid[] {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.ceil(len / 0.25);
  const out: Solid[] = [];
  for (let i = 0; i <= n; i++) {
    const cx = x1 + ((x2 - x1) * i) / n, cy = y1 + ((y2 - y1) * i) / n;
    out.push({ x: cx - 0.25, y: cy - 0.25, w: 0.5, h: 0.5, kind: "wall", color: "#6b4a33", height: 0, art: "hidden" });
  }
  out.push({
    x: Math.min(x1, x2) - 0.25, y: Math.min(y1, y2) - 0.25, w: Math.abs(x2 - x1) + 0.5, h: Math.abs(y2 - y1) + 0.5,
    kind: "wall", color: "#6b4a33", height: 1.2, art: "fenceLine", line: { x1, y1, x2, y2 }, collide: false,
  });
  return out;
}

export const yardSolids: Solid[] = [
  // fences along the real property lines
  ...FENCE.slice(0, -1).flatMap(([x1, y1], i) => fenceRun(x1, y1, FENCE[i + 1][0], FENCE[i + 1][1])),
  // close off the side yards where they run past the house toward the front
  ...fenceRun(8.4, 63.7, HOUSE.x, 63.7),
  ...fenceRun(HOUSE.x + HOUSE.w, 63.7, 101, 63.7),
  // the house itself, seen as its roof (the dog can't walk onto it)
  { ...HOUSE, kind: "wall", color: "#3d4048", height: 0.4, art: "houseRoof", label: "House" },
  // deck where the photo's bump-out is: boards (flat), railing on N and W, stairs on the east
  { ...DECK, kind: "furniture", color: "#8a6a4a", height: 0, art: "deck", collide: false, flat: true },
  { x: DECK.x, y: DECK.y, w: DECK.w, h: 0.35, kind: "wall", color: "#f4f1ea", height: 1, art: "railing" },
  { x: DECK.x, y: DECK.y, w: 0.35, h: DECK.h, kind: "wall", color: "#f4f1ea", height: 1, art: "railing" },
  {
    x: DECK.x + DECK.w - 0.35, y: DECK_STAIRS.y + DECK_STAIRS.h, w: 0.35, h: DECK.y + DECK.h - DECK_STAIRS.y - DECK_STAIRS.h,
    kind: "wall", color: "#f4f1ea", height: 1, art: "railing",
  },
  { ...HOT_TUB, kind: "furniture", color: "#5b4a3a", height: 1.1, art: "hotTub", label: "Hot Tub" },
  // smoker on the deck by the hot tub, smoking chicken
  thing("Smoker", 68.4, 46.6, 3, 2.6, "#1c1c20", 1.6, "smoker"),
  // patio set on the deck: a table with four chairs around it
  thing("Patio Table", 57.3, 43.6, 3.6, 3, "#2b2e33", 1, "patioTable"),
  thing("Patio Chair", 58.1, 41.3, 2, 1.6, "#2b2e33", 1, "patioChairS"),
  thing("Patio Chair", 58.1, 47, 2, 1.6, "#2b2e33", 1, "patioChairN"),
  thing("Patio Chair", 55, 44.2, 1.6, 1.9, "#2b2e33", 1, "patioChairE"),
  thing("Patio Chair", 61.6, 44.2, 1.6, 1.9, "#2b2e33", 1, "patioChairW"),
  { ...DECK_STAIRS, kind: "furniture", color: "#8a6a4a", height: 0, art: "deckStairs", collide: false, flat: true },
  // raised garden beds: two staggered columns on gravel by the west fence
  ...[0, 1, 2, 3].map((r) => thing("Garden Bed", 14.6, 36.6 + r * 5.2, 3.2, 4.2, "#8a5a34", 0.8, "gardenBed")),
  ...[0, 1, 2, 3].map((r) => thing("Garden Bed", 8.8, 39 + r * 5.2, 3.2, 4.2, "#8a5a34", 0.8, "gardenBed")),
  // the far corner: a shed with a soccer goal beside it, facing the lawn
  thing("Shed", 103.5, 22, 8.5, 12, "#7a5a3c", 2.4, "shed"),
  thing("Soccer Goal", 96.8, 23.5, 3.2, 10, "#ffffff", 2.2, "goal"),
  // decorated Christmas trees out on the snowy lawn
  thing("Christmas Tree", 49, 9, 2.6, 2.4, "#2f6b3a", 6, "tree"),
  thing("Christmas Tree", 71, 4.5, 2.6, 2.4, "#2f6b3a", 6, "tree"),
  thing("Christmas Tree", 87.5, 11, 2.6, 2.4, "#2f6b3a", 6, "tree"),
  thing("Christmas Tree", 31, 31, 2.6, 2.4, "#2f6b3a", 6, "tree"),
];

let cache: HTMLCanvasElement | null = null;
const M = 18;

function poly(ctx: Ctx, pts: [number, number][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), px(y)) : ctx.moveTo(px(x), px(y))));
  ctx.closePath();
}

function build() {
  const c = document.createElement("canvas");
  c.width = px(YARD_WIDTH + M * 2);
  c.height = px(YARD_DEPTH + M * 2);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(M), px(M));
  // neighbors' yards: plain snow
  snowField(ctx, -px(M), -px(M), c.width, c.height, 88);
  const r = rng(5);
  const W = px(YARD_WIDTH), H = px(YARD_DEPTH);
  // inside the fence: gravel landscaping peeking through the snow, with bushes
  ctx.save();
  poly(ctx, FENCE);
  ctx.clip();
  rect(ctx, 0, 0, W, H, "#b9bec4");
  for (let i = 0; i < (W * H) / 3; i++) {
    rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 1, r() < 0.4 ? "#8f969e" : r() < 0.7 ? "#eef3f8" : "#a5abb2");
  }
  for (let i = 0; i < (W * H) / 220; i++) {
    rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 4 + Math.floor(r() * 6), 2 + Math.floor(r() * 3), "#e8eff6");
  }
  for (let i = 0; i < 26; i++) {
    const bx = Math.floor(r() * W), by = Math.floor(r() * H);
    rect(ctx, bx - 3, by - 2, 7, 5, "#2f5a2c");
    rect(ctx, bx - 2, by - 3, 5, 2, "#eef3f8");
  }
  ctx.restore();
  // the big lawn, now deep snow
  ctx.save();
  poly(ctx, LAWN);
  ctx.clip();
  snowField(ctx, 0, 0, W, H, 91);
  ctx.restore();
  ctx.strokeStyle = "#c6d4e3"; // soft edge where snow meets gravel
  ctx.lineWidth = 1;
  poly(ctx, LAWN);
  ctx.stroke();
  // putting green: kept green, with the hole and flag
  const gx = px(GREEN.x), gy = px(GREEN.y), gw = px(GREEN.w), gh = px(GREEN.h);
  rect(ctx, gx - 1, gy - 1, gw + 2, gh + 2, "#2f5a24");
  rect(ctx, gx, gy, gw, gh, "#5aa83a");
  for (let i = 0; i < (gw * gh) / 4; i++) {
    rect(ctx, gx + Math.floor(r() * gw), gy + Math.floor(r() * gh), 1, 1, r() < 0.5 ? "#6cbd48" : "#4a9530");
  }
  const hx = gx + Math.floor(gw * 0.35), hy = gy + Math.floor(gh * 0.5);
  rect(ctx, hx - 1, hy - 1, 3, 2, "#1d2a14"); // hole
  rect(ctx, hx, hy - 12, 1, 12, "#e8e8e8"); // flag pole
  rect(ctx, hx + 1, hy - 12, 5, 3, "#d32f2f");
  // doormat in front of the walk-out basement door, under the deck's north side
  rect(ctx, px(59.6), px(39.1), px(4.2), px(1), "#4b3322");
  rect(ctx, px(59.6) + 1, px(39.1) + 1, px(4.2) - 2, px(1) - 2, "#8a6a3f");
  rect(ctx, px(59.6) + 3, px(39.1) + 3, px(4.2) - 6, 1, "#a8322b");
  // shadow the house throws on the snow, pines over the fence, a snowman on the lawn
  rect(ctx, px(HOUSE.x), px(HOUSE.y - 1), px(HOUSE.w), px(1), "rgba(110,135,175,0.25)");
  for (const [x, y, sz] of [[-6, 30, 9], [30, -5, 8], [80, -5, 8], [121, 18, 9], [121, 50, 8]]) {
    pine(ctx, px(x), px(y), sz);
  }
  snowman(ctx, px(64), px(24));
  return c;
}

export function drawYardGround(ctx: Ctx) {
  if (!cache) cache = build();
  rect(ctx, -px(M) - 2000, -px(M) - 2000, cache.width + 4000, cache.height + 4000, "#dde7f1");
  ctx.drawImage(cache, -px(M), -px(M));
}

export function drawYardOverlay(ctx: Ctx, t: number) {
  // snow falls everywhere except on the roof
  drawSnow(ctx, t, YARD_WIDTH, YARD_DEPTH, (x, y) =>
    x > px(HOUSE.x) && x < px(HOUSE.x + HOUSE.w) && y > px(HOUSE.y - 1));
}

// ---------------------------------------------------------------- sprites

type Box = { X: number; Y: number; W: number; H: number; L: number };
const box = (s: Solid): Box => {
  const X = px(s.x), Y = px(s.y);
  return { X, Y, W: px(s.x + s.w) - X, H: px(s.y + s.h) - Y, L: px(s.height) };
};

/** The house seen from above: dark shingled roof with hip ridges and a skylight. */
export function drawHouseRoof(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 400, OUT);
  rect(ctx, X, Y - L, W, H + L + 400, "#3d4048");
  for (let yy = Y - L + 2; yy < Y + H + 400; yy += 3) rect(ctx, X, yy, W, 1, "#353841"); // shingle rows
  for (let i = 0; i < 6; i++) { // hip ridges
    const rx = X + Math.floor((W * (i + 1)) / 7);
    rect(ctx, rx, Y - L, 1, H + 400, "#4b4f58");
  }
  rect(ctx, X, Y - L, W, 2, "#e8eff6"); // snow along the eave
  rect(ctx, X + Math.floor(W * 0.45), Y - L + 10, 6, 9, "#9fb3c2"); // skylight
}

/** Deck boards running east–west. */
export function drawDeck(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = box(s);
  rect(ctx, X - 1, Y - 1, W + 2, H + 2, OUT);
  for (let yy = 0; yy < H; yy += 3) {
    rect(ctx, X, Y + yy, W, 2, yy % 6 ? "#9c7652" : "#8f6a48");
    rect(ctx, X, Y + yy + 2, W, 1, "#6b4a33");
  }
  rect(ctx, X + 4, Y + 4, W - 8, 2, "rgba(255,255,255,0.35)"); // dusting of snow
}

/** Steps off the deck going down to the east. */
export function drawDeckStairs(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = box(s);
  rect(ctx, X - 1, Y - 1, W + 2, H + 2, OUT);
  for (let k = 0; k < 4; k++) {
    const v = 150 - k * 14;
    rect(ctx, X + Math.floor((W * k) / 4), Y, Math.ceil(W / 4), H, `rgb(${v},${v - 30},${v - 55})`);
    rect(ctx, X + Math.floor((W * k) / 4), Y, 1, H, "#e8eff6");
  }
}

/** White deck railing: posts with a top rail. */
export function drawRailing(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y - L, W, H, "#f4f1ea");
  if (W > H) for (let xx = X + 2; xx < X + W - 1; xx += 4) rect(ctx, xx, Y - L + H, 1, L, "#e0dbd1");
  else rect(ctx, X, Y - L + H, W, L, "#e0dbd1");
}

/** Wood privacy fence along any line, snow on top, drawn a pixel column at a time. */
export function drawFenceLine(ctx: Ctx, s: Solid) {
  const l = s.line!;
  const L = px(s.height);
  let ax = px(l.x1), ay = px(l.y1), bx = px(l.x2), by = px(l.y2);
  if (ax > bx) [ax, ay, bx, by] = [bx, by, ax, ay];
  if (bx === ax) { // straight north–south run
    const top = Math.min(ay, by), bot = Math.max(ay, by);
    rect(ctx, ax - 2, top - L - 1, 5, bot - top + L + 2, OUT);
    rect(ctx, ax - 1, top - L, 3, bot - top, "#eef3f8");
    rect(ctx, ax - 1, bot - L, 3, L, "#6b4a33");
    return;
  }
  for (let x = ax; x <= bx; x++) {
    const y = Math.round(ay + ((by - ay) * (x - ax)) / (bx - ax));
    rect(ctx, x, y - L - 2, 1, L + 4, OUT);
    rect(ctx, x, y - L - 1, 1, 2, "#eef3f8"); // snow cap
    rect(ctx, x, y - L + 1, 1, L, x % 4 === 0 ? "#57391f" : "#6b4a33");
  }
}

/** Garden shed: black shingled roof with its ridge running east–west, beige siding, doors on the west side. */
export function drawShed(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X + 2, Y + H, W, 3, "rgba(60,80,110,0.25)"); // shadow on the snow
  rect(ctx, X - 2, Y - L - 2, W + 4, H + L + 3, OUT);
  // roof: two slopes meeting at a ridge across the middle; the far (north) slope
  // catches more light, the near one is darker. Black shingles with a dusting of snow.
  const ry = Y - L + Math.floor(H / 2);
  for (let yy = Y - L - 1; yy < Y + H - L; yy++) {
    const near = yy >= ry;
    rect(ctx, X - 1, yy, W + 2, 1, near ? "#1c1d21" : "#2c2e34");
    if ((yy - ry) % 3 === 0) rect(ctx, X - 1, yy, W + 2, 1, near ? "#121316" : "#24262b"); // shingle rows
  }
  for (let yy = Y - L; yy < Y + H - L; yy += 3) { // staggered shingle tabs
    for (let xx = X + ((yy / 3) % 2 ? 2 : 0); xx < X + W; xx += 4) rect(ctx, xx, yy, 1, 1, "#3a3d44");
  }
  rect(ctx, X - 1, ry - 1, W + 2, 2, "#4a4d55"); // ridge cap
  rect(ctx, X + 2, ry - 1, W - 6, 1, "#eef3f8"); // snow along the ridge
  rect(ctx, X + 4, Y - L + 2, 5, 1, "#e8eff6"); // snow patches
  rect(ctx, X + W - 10, ry + 4, 6, 1, "#e8eff6");
  rect(ctx, X - 1, Y + H - L - 1, W + 2, 1, "#eef3f8"); // snow on the front eave
  // front wall: beige board-and-batten siding with white trim and a little window
  const fy = Y + H - L;
  rect(ctx, X, fy, W, L, "#d9c7a3");
  for (let xx = X + 2; xx < X + W - 1; xx += 4) rect(ctx, xx, fy, 1, L, "#bfac88");
  rect(ctx, X, fy, 1, L, "#f4f1ea");
  rect(ctx, X + W - 1, fy, 1, L, "#f4f1ea");
  const wx = X + Math.floor(W / 2) - 3, wy = fy + 4;
  rect(ctx, wx - 1, wy - 1, 8, 7, "#f4f1ea");
  rect(ctx, wx, wy, 6, 5, "#2b4470");
  rect(ctx, wx + 3, wy, 1, 5, "#f4f1ea");
  rect(ctx, wx, wy + 2, 6, 1, "#f4f1ea");
  // double doors on the west side, seen edge-on along that wall, with a trodden threshold
  const dTop = Y - L + Math.floor(H * 0.25), dH = Math.floor(H * 0.5);
  rect(ctx, X - 7, dTop + 2, 5, dH - 4, "#c6d4e3");
  rect(ctx, X - 3, dTop - 1, 4, dH + 2, OUT);
  rect(ctx, X - 2, dTop, 2, dH, "#f4f1ea");
  rect(ctx, X - 2, dTop + Math.floor(dH / 2), 2, 1, OUT);
  rect(ctx, X - 2, dTop + Math.floor(dH / 2) - 3, 1, 2, "#2a2a2a");
  rect(ctx, X - 2, dTop + Math.floor(dH / 2) + 2, 1, 2, "#2a2a2a");
}

/**
 * Soccer goal opening west toward the lawn: two posts and a crossbar along the
 * west edge, with the net sloping back down to the ground on the east side.
 */
export function drawGoal(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X + 2, Y + H, W, 2, "rgba(60,80,110,0.22)"); // shadow on the snow
  // net: a mesh from the crossbar (west, raised) back to the ground (east)
  for (let i = 0; i <= W; i++) {
    const lift = Math.round(L * (1 - i / W)); // net drops from bar height to the ground
    for (let yy = Y - lift; yy < Y + H - lift; yy++) {
      if ((yy + i) % 3 === 0 || i % 3 === 0) rect(ctx, X + i, yy, 1, 1, "#7d8b99"); // grey mesh shows on snow
    }
    rect(ctx, X + i, Y + H - lift - 1, 1, 1, "#5f6c79"); // net's bottom edge
  }
  rect(ctx, X + W, Y, 1, H, "#5f6c79"); // back ground bar
  // side nets: triangles from each post back to the ground bar
  for (const sy of [Y, Y + H - 1]) {
    for (let i = 0; i <= W; i++) {
      const lift = Math.round(L * (1 - i / W));
      for (let k = 0; k <= lift; k += 2) rect(ctx, X + i, sy - k, 1, 1, "#7d8b99");
    }
  }
  // frame: crossbar along the west edge, posts at each end
  rect(ctx, X - 2, Y - L - 1, 4, H + 2, OUT);
  rect(ctx, X - 1, Y - L, 2, H, "#ffffff");
  for (const py of [Y, Y + H - 1]) {
    rect(ctx, X - 2, py - L, 4, L + 2, OUT);
    rect(ctx, X - 1, py - L, 2, L + 1, "#ffffff");
  }
  rect(ctx, X - 1, Y - L, 1, H, "#eef3f8"); // highlight
}

export function drawGardenBed(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y + H - L, W, L, "#8a5a34");
  for (let xx = X + 3; xx < X + W; xx += 6) rect(ctx, xx, Y + H - L, 1, L, "#6b4426");
  rect(ctx, X, Y - L, W, H, "#7a4a2a"); // soil rim
  rect(ctx, X + 2, Y - L + 2, W - 4, H - 4, "#eef3f8"); // snow cap
  rect(ctx, X + 3, Y - L + 3, 3, 1, "#ffffff");
}

/** Square hot tub: wood surround, glowing blue water with bubbles popping and steam drifting up. */
export function drawHotTub(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X + 2, Y + H, W, 2, "rgba(40,20,10,0.25)");
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  // wood cabinet sides
  rect(ctx, X, Y + H - L, W, L, "#6b4a33");
  for (let xx = X + 2; xx < X + W; xx += 3) rect(ctx, xx, Y + H - L, 1, L, "#57391f");
  // rim with snow on the corners
  rect(ctx, X, Y - L, W, H, "#8a6a4a");
  rect(ctx, X, Y - L, 3, 2, "#eef3f8");
  rect(ctx, X + W - 3, Y - L, 3, 2, "#eef3f8");
  // water
  const wx = X + 3, wy = Y - L + 3, ww = W - 6, wh = H - 6;
  rect(ctx, wx, wy, ww, wh, "#2f8fbf");
  rect(ctx, wx + 1, wy + 1, ww - 2, wh - 2, "#4fb6dd");
  // little underwater light glow in the middle
  rect(ctx, wx + Math.floor(ww / 2) - 3, wy + Math.floor(wh / 2) - 2, 6, 4, "#7fd3f0");
  // bubbles: each pops up at its own spot on a loop
  for (let i = 0; i < 14; i++) {
    const phase = ((t / 500 + i * 0.37) % 1);
    const bx = wx + 1 + Math.floor(hash(i * 3.3) * (ww - 3));
    const by = wy + 1 + Math.floor(hash(i * 7.1) * (wh - 3));
    if (phase < 0.6) rect(ctx, bx, by, 1, 1, "#d6f3ff");
    else if (phase < 0.85) rect(ctx, bx - 1, by - 1, 2, 2, "#eafaff");
  }
  // steam: soft wisps rising and fading above the water
  for (let i = 0; i < 8; i++) {
    const phase = ((t / 1600 + i * 0.125) % 1);
    const sx = wx + Math.floor(hash(i * 5.7) * ww) + Math.round(Math.sin(t / 400 + i) * 2);
    const sy = wy + Math.floor(wh / 2) - Math.floor(phase * 22);
    const a = (1 - phase) * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.fillRect(sx, sy, 3, 2);
    ctx.fillRect(sx + 1, sy - 2, 2, 2);
  }
}

/** Round black metal patio table with a dusting of snow. */
export function drawPatioTable(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = box(s);
  const cx = X + Math.floor(W / 2), cy = Y - L + Math.floor(H / 2);
  rect(ctx, cx - 4, Y + H - 2, 10, 2, "rgba(40,20,10,0.25)"); // shadow
  rect(ctx, cx - 1, cy, 2, L + Math.floor(H / 2), "#1c1e22"); // pedestal
  rect(ctx, cx - 4, Y + H - 2, 8, 1, "#1c1e22"); // foot
  const rx = Math.floor(W / 2), ry = Math.floor(H / 2);
  for (let dy = -ry - 1; dy <= ry + 1; dy++) { // outlined round top
    const half = Math.round((rx + 1) * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 1) * (ry + 1)))));
    rect(ctx, cx - half, cy + dy, half * 2, 1, OUT);
  }
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
    rect(ctx, cx - half, cy + dy, half * 2, 1, dy < -ry / 2 ? "#3d4148" : "#2b2e33");
    for (let xx = cx - half + 1; xx < cx + half; xx += 3) rect(ctx, xx, cy + dy, 1, 1, "#1f2125"); // mesh
  }
  rect(ctx, cx - 5, cy - 2, 6, 1, "#eef3f8"); // snow dusting
  rect(ctx, cx + 1, cy + 2, 4, 1, "#eef3f8");
}

/** Black metal patio chair; `facing` is the side its seat faces (toward the table). */
export function drawPatioChair(ctx: Ctx, s: Solid, facing: "N" | "S" | "E" | "W") {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X + 1, Y + H, W, 1, "rgba(40,20,10,0.22)");
  const sy = Y - L + 2; // seat top
  rect(ctx, X - 1, sy - 1, W + 2, H + L - 1, OUT);
  rect(ctx, X, Y + H - L + 1, W, L - 2, "#1c1e22"); // legs/front
  rect(ctx, X, sy, W, H - 2, "#3d4148"); // seat
  rect(ctx, X + 2, sy + 2, W - 4, 1, "#eef3f8"); // snow on the seat
  // backrest on the side away from the table, drawn taller
  if (facing === "S") { rect(ctx, X - 1, sy - 7, W + 2, 6, OUT); rect(ctx, X, sy - 6, W, 4, "#2b2e33"); }
  if (facing === "N") { rect(ctx, X - 1, Y + H - 8, W + 2, 6, OUT); rect(ctx, X, Y + H - 7, W, 4, "#2b2e33"); }
  if (facing === "E") { rect(ctx, X - 1, sy - 6, 3, H + 4, OUT); rect(ctx, X, sy - 5, 1, H + 2, "#2b2e33"); }
  if (facing === "W") { rect(ctx, X + W - 2, sy - 6, 3, H + 4, OUT); rect(ctx, X + W - 1, sy - 5, 1, H + 2, "#2b2e33"); }
}

/** Offset barrel smoker with the lid propped open on two golden chickens, smoke curling up. */
export function drawSmoker(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H, L } = box(s);
  rect(ctx, X + 2, Y + H, W, 2, "rgba(40,20,10,0.25)");
  // legs
  rect(ctx, X + 1, Y + H - L + 6, 1, L - 6, "#111114");
  rect(ctx, X + W - 2, Y + H - L + 6, 1, L - 6, "#111114");
  // barrel body
  const by = Y - L + 2;
  rect(ctx, X - 1, by - 1, W + 2, H + 7, OUT);
  rect(ctx, X, by, W, H + 5, "#2a2a30");
  rect(ctx, X, by + H + 3, W, 2, "#1a1a1e");
  // open lid tipped back, showing the grate and two chickens
  rect(ctx, X, by - 5, W, 5, "#1f1f24");
  rect(ctx, X + 1, by - 4, W - 2, 1, "#3a3a42");
  rect(ctx, X + 2, by + 1, W - 4, H, "#3a2a20"); // inside
  for (let xx = X + 2; xx < X + W - 2; xx += 2) rect(ctx, xx, by + 1, 1, H, "#555"); // grate
  for (const cx of [X + 6, X + W - 8]) { // golden-brown chickens with drumsticks
    rect(ctx, cx - 3, by + 3, 7, 6, OUT);
    rect(ctx, cx - 2, by + 4, 5, 4, "#c8781e");
    rect(ctx, cx - 1, by + 4, 2, 1, "#e9a64a"); // shine
    rect(ctx, cx - 4, by + 7, 2, 2, "#b5651a");
    rect(ctx, cx + 3, by + 7, 2, 2, "#b5651a");
  }
  // firebox on the side with a glowing vent
  rect(ctx, X + W, by + 4, 4, 6, OUT);
  rect(ctx, X + W, by + 5, 3, 4, "#2a2a30");
  rect(ctx, X + W + 1, by + 7, 1, 1, Math.sin(t / 120) > 0 ? "#ff8a2a" : "#ffb347");
  // chimney with smoke puffs drifting up and fading
  rect(ctx, X - 2, by - 10, 2, 10, OUT);
  rect(ctx, X - 1, by - 9, 1, 9, "#3a3a42");
  for (let i = 0; i < 6; i++) {
    const phase = (t / 1800 + i / 6) % 1;
    const sx = X - 2 + Math.round(Math.sin(t / 500 + i) * 2 + phase * 4);
    const sy = by - 11 - Math.floor(phase * 26);
    const r = 1 + Math.floor(phase * 3);
    ctx.fillStyle = `rgba(225,225,230,${((1 - phase) * 0.55).toFixed(3)})`;
    ctx.fillRect(sx - r, sy - r, r * 2 + 1, r * 2);
  }
}

/** Little orange fox, side view; facing 1 = right, -1 = left. walkFrame 0 = sitting still. */
export function drawFox(ctx: Ctx, x: number, y: number, facing: 1 | -1, walkFrame: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.save();
  ctx.translate(x, y);
  if (facing === -1) ctx.scale(-1, 1);
  const r = (rx: number, ry: number, w: number, h: number, c: string) => rect(ctx, rx, ry, w, h, c);
  const moving = walkFrame > 0;
  const f = Math.floor(walkFrame * 2) % 2;
  const bob = moving && f ? -1 : 0;
  r(-6, -1, 12, 2, "rgba(40,30,20,0.22)"); // shadow
  // legs (black socks), scissoring when running
  const a = moving ? (f ? 2 : -2) : 0;
  for (const [lx, d] of [[-4, a], [3, -a]] as const) {
    r(lx + d, -5 + bob, 1, 5 - bob, "#c7601f"); // thin leg
    r(lx + d, -2, 1, 2, "#1a120e"); // black sock
  }
  // big bushy tail with a white tip, swishing
  const sw = Math.round(Math.sin(t / 150) * 1);
  r(-12, -9 + bob + sw, 7, 5, OUT);
  r(-11, -8 + bob + sw, 5, 3, "#e0742a");
  r(-12, -8 + bob + sw, 2, 3, "#f6f3ec");
  // body
  r(-6, -10 + bob, 12, 6, OUT);
  r(-5, -9 + bob, 10, 4, "#e0742a");
  r(-5, -9 + bob, 10, 1, "#f08a3c");
  r(1, -6 + bob, 4, 1, "#f6f3ec"); // white belly
  // head with pointy ears, white muzzle, black nose
  r(4, -14 + bob, 6, 6, OUT);
  r(5, -13 + bob, 4, 4, "#e0742a");
  r(4, -16 + bob, 2, 3, OUT); r(5, -15 + bob, 1, 2, "#e0742a"); // ear
  r(7, -16 + bob, 2, 3, OUT); r(7, -15 + bob, 1, 2, "#e0742a"); // ear
  r(8, -11 + bob, 3, 2, "#f6f3ec"); // muzzle
  r(10, -11 + bob, 1, 1, "#111"); // nose
  r(7, -12 + bob, 1, 1, "#111"); // eye
  ctx.restore();
}
