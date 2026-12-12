// The front of the house at winter dusk, for the intro screen. Its own 384 × 216
// art-pixel scene (scaled up crisply by the intro), drawn from the user's photo:
// two front-facing gables upstairs (board-and-batten), lap siding between, a hip
// roof wrapping the first floor, a stone gable over the single garage door, the
// white double garage door, and a porch with columns and a black front door —
// plus snow on every roof, warm windows, twinkling lights and a wreath.
import { OUT, rect, rng, type Ctx } from "./draw";

export const SCENE_W = 384;
export const SCENE_H = 216;

const SIDING = "#bdb29c", SIDING_D = "#a89e88", SIDING_L = "#cbc1ab";
const TRIM = "#f4f1ea", TRIM_S = "#d6d1c7";
const SHINGLE = "#4a4d55";
const STONE = ["#dedad2", "#c9c4ba", "#ece9e3", "#b5b0a6"];
const SNOW = "#f2f6fa", SNOW_S = "#cdd9e6";
const GLASS = "#f3c46a", GLASS_L = "#ffdf96";

let still: HTMLCanvasElement | null = null;

/** Wall face under a gable: a triangle (apex px,py) over a rectangle down to `bottom`. */
function gableFace(ctx: Ctx, px: number, py: number, x1: number, x2: number, eaveY: number, bottom: number, batten: boolean) {
  for (let y = py; y <= bottom; y++) {
    const t = Math.min(1, (y - py) / (eaveY - py));
    const l = Math.round(px + (x1 - px) * t), r = Math.round(px + (x2 - px) * t);
    rect(ctx, l, y, r - l + 1, 1, SIDING_L);
    if (batten) for (let x = l + ((l - x1) % 5 === 0 ? 0 : 5 - ((l - x1) % 5)); x <= r; x += 5) rect(ctx, x, y, 1, 1, SIDING_D);
  }
}

/** Gable roof edge: thick sloped band (snow on top, shingles, white fascia) from apex down both sides past the walls. */
function gableRoof(ctx: Ctx, px: number, py: number, halfW: number, eaveY: number, over = 6) {
  const slope = (eaveY - py) / halfW;
  for (let dx = -(halfW + over); dx <= halfW + over; dx++) {
    const x = px + dx, y = Math.round(py + Math.abs(dx) * slope);
    rect(ctx, x, y - 4, 1, 2, SNOW); // snow on the roof
    rect(ctx, x, y - 2, 1, 1, SNOW_S);
    rect(ctx, x, y - 1, 1, 2, SHINGLE);
    rect(ctx, x, y + 1, 1, 2, TRIM); // fascia
    rect(ctx, x, y + 3, 1, 1, TRIM_S);
  }
  rect(ctx, px - 1, py - 5, 3, 2, SNOW); // snow cap on the ridge
}

/** Hip roof across a wall: sloped snowy band from topY (inset) to eaveY (overhanging). */
function hipRoof(ctx: Ctx, x1: number, x2: number, topY: number, eaveY: number) {
  for (let y = topY; y <= eaveY; y++) {
    const inset = Math.round(((eaveY - y) / (eaveY - topY)) * 10);
    const k = (y - topY) / (eaveY - topY);
    rect(ctx, x1 + inset, y, x2 - x1 - inset * 2, 1, k < 0.6 ? SNOW : k < 0.85 ? SNOW_S : SHINGLE);
    if (k < 0.6 && (y % 3 === 0)) for (let x = x1 + inset + 3; x < x2 - inset; x += 9) rect(ctx, x, y, 4, 1, "#e3eaf2");
  }
  rect(ctx, x1, eaveY + 1, x2 - x1, 2, TRIM);
  rect(ctx, x1, eaveY + 3, x2 - x1, 1, TRIM_S);
  // icicles
  for (let x = x1 + 3; x < x2 - 2; x += 7) rect(ctx, x, eaveY + 4, 1, 2 + (x % 3), "#e6f2fb");
}

function windowBox(ctx: Ctx, x: number, y: number, w: number, h: number, grid = true) {
  rect(ctx, x - 2, y - 2, w + 4, h + 4, TRIM);
  rect(ctx, x - 2, y + h + 1, w + 4, 1, TRIM_S);
  rect(ctx, x, y, w, h, GLASS);
  rect(ctx, x, y, w, Math.floor(h * 0.45), GLASS_L);
  if (grid) {
    rect(ctx, x + Math.floor(w / 2), y, 1, h, TRIM);
    rect(ctx, x, y + Math.floor(h / 2), w, 1, TRIM);
  }
  rect(ctx, x + 1, y + 1, 2, Math.floor(h / 3), "#fff2c8"); // glare
}

function garageDoor(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x - 2, y - 2, w + 4, h + 2, TRIM);
  rect(ctx, x, y, w, h, "#f3f2ee");
  for (let yy = y + 7; yy < y + h; yy += 7) { rect(ctx, x, yy, w, 1, "#d2d0ca"); rect(ctx, x, yy + 1, w, 1, "#fbfaf7"); }
  const panes = Math.max(2, Math.round(w / 12));
  for (let i = 0; i < panes; i++) { // window row across the top
    const px = x + 2 + Math.round((i * (w - 4)) / panes);
    rect(ctx, px, y + 2, Math.round((w - 4) / panes) - 2, 3, "#5d6a78");
  }
}

function lantern(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 1, y - 2, 5, 9, "#1a1a1e");
  rect(ctx, x, y, 3, 5, "#ffd98a");
  rect(ctx, x + 1, y - 3, 1, 1, "#1a1a1e");
}

function lapSiding(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x, y, w, h, SIDING);
  for (let yy = y + 3; yy < y + h; yy += 4) rect(ctx, x, yy, w, 1, SIDING_D);
}

function buildStill(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SCENE_W;
  c.height = SCENE_H;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const r = rng(12);
  // dusk sky + stars
  const bands = ["#243559", "#2b3f6b", "#34507e", "#41638f", "#5677a0", "#7290b3", "#93abc6", "#b5c6d8"];
  for (let i = 0; i < 160; i++) rect(ctx, 0, i, SCENE_W, 1, bands[Math.min(bands.length - 1, Math.floor((i / 160) * bands.length))]);
  for (let i = 0; i < 45; i++) rect(ctx, Math.floor(r() * SCENE_W), Math.floor(r() * 70), 1, 1, "#e8eef8");
  // distant snowy hills
  for (let x = 0; x < SCENE_W; x++) {
    const h = 140 + Math.round(Math.sin(x / 41) * 5 + Math.sin(x / 15) * 2);
    rect(ctx, x, h, 1, 162 - h, "#d3dfeb");
  }
  // snowy ground
  rect(ctx, 0, 160, SCENE_W, SCENE_H - 160, SNOW);
  for (let i = 0; i < 600; i++) rect(ctx, Math.floor(r() * SCENE_W), 160 + Math.floor(r() * 56), 2, 1, r() < 0.5 ? "#ffffff" : SNOW_S);

  // ================= upstairs =================
  lapSiding(ctx, 88, 56, 222, 62); // the main upper wall
  // left (big) gable: board-and-batten face, two windows
  gableFace(ctx, 166, 20, 98, 234, 56, 117, true);
  // right (small) gable
  gableFace(ctx, 278, 36, 250, 306, 58, 117, true);
  // hip roof between/beside the gables
  hipRoof(ctx, 84, 314, 46, 54);
  gableRoof(ctx, 166, 18, 68, 56);
  gableRoof(ctx, 278, 34, 28, 58);
  // upstairs windows (two under the big gable, one in the middle, one under the small gable, one at the end)
  windowBox(ctx, 118, 70, 24, 30); windowBox(ctx, 188, 70, 24, 30);
  windowBox(ctx, 240, 74, 16, 24);
  windowBox(ctx, 268, 72, 20, 26);
  windowBox(ctx, 294, 76, 10, 20, false);

  // ================= first floor =================
  lapSiding(ctx, 58, 126, 280, 36);
  // hip roof wrapping the whole first floor
  hipRoof(ctx, 50, 346, 112, 124);
  // stone gable over the single garage door
  for (let y = 98; y <= 161; y++) {
    const t = Math.min(1, (y - 98) / 24);
    const l = Math.round(206 + (172 - 206) * t), rr = Math.round(206 + (242 - 206) * t);
    rect(ctx, l, y, rr - l + 1, 1, STONE[0]);
  }
  for (let y = 100; y < 161; y += 4) { // ledgestone courses
    const t = Math.min(1, (y - 98) / 24);
    const l = Math.round(206 + (172 - 206) * t), rr = Math.round(206 + (242 - 206) * t);
    for (let x = l + ((y / 4) % 2) * 4; x < rr - 2; x += 8 + ((x * 7 + y) % 3)) rect(ctx, x, y, 6, 3, STONE[(x + y) % 4]);
  }
  gableRoof(ctx, 206, 96, 36, 122, 4);
  rect(ctx, 201, 106, 10, 8, TRIM); rect(ctx, 202, 107, 8, 6, "#d8d3c8"); // gable vent
  for (let yy = 108; yy < 113; yy += 2) rect(ctx, 202, yy, 8, 1, "#bdb8ad");
  // double garage + single garage
  garageDoor(ctx, 68, 128, 94, 33);
  garageDoor(ctx, 184, 130, 44, 31);
  rect(ctx, 58, 150, 10, 11, STONE[1]); rect(ctx, 162, 150, 10, 11, STONE[1]); // stone wainscot
  // porch: stone base, black front door with sidelights, big window, white columns
  rect(ctx, 242, 148, 96, 13, STONE[0]);
  for (let x = 244; x < 336; x += 8) rect(ctx, x, 150 + (x % 3), 6, 3, STONE[1]);
  rect(ctx, 254, 128, 30, 33, TRIM);
  rect(ctx, 256, 130, 6, 31, GLASS); rect(ctx, 276, 130, 6, 31, GLASS); // sidelights
  rect(ctx, 263, 130, 12, 31, "#1c1c22"); rect(ctx, 265, 132, 8, 9, "#4a5664"); // door + glass
  rect(ctx, 272, 146, 1, 2, "#c9a74a"); // handle
  for (let a = 0; a < 18; a++) { // wreath
    const ang = (a / 18) * Math.PI * 2;
    rect(ctx, 268 + Math.round(Math.cos(ang) * 4), 146 + Math.round(Math.sin(ang) * 4), 2, 2, a % 4 ? "#2f6b3a" : "#3f8a4a");
  }
  rect(ctx, 267, 150, 3, 2, "#c62828");
  windowBox(ctx, 292, 130, 26, 18);
  for (const x of [288, 330]) { // porch columns
    rect(ctx, x - 1, 124, 8, 38, OUT);
    rect(ctx, x, 124, 6, 37, TRIM);
    rect(ctx, x + 4, 124, 2, 37, TRIM_S);
    rect(ctx, x - 1, 155, 8, 6, STONE[1]);
  }
  // porch steps
  rect(ctx, 248, 161, 46, 3, "#c9c4ba"); rect(ctx, 244, 164, 54, 3, "#d6d1c7");
  // lanterns by the garages and the door
  lantern(ctx, 62, 134); lantern(ctx, 165, 134); lantern(ctx, 178, 134); lantern(ctx, 232, 134);
  lantern(ctx, 249, 136);

  // ================= yard =================
  // driveway (shoveled concrete with expansion joints) + walkway to the porch
  for (let y = 161; y < SCENE_H; y++) {
    const t = (y - 161) / (SCENE_H - 161);
    const l = Math.round(64 - t * 30), rr = Math.round(232 + t * 10);
    rect(ctx, l, y, rr - l, 1, y % 13 === 0 ? "#7d8288" : "#9ba1a7");
  }
  for (let y = 167; y < SCENE_H; y++) rect(ctx, 248 + Math.round((y - 167) * 0.15), y, 26, 1, y % 11 === 0 ? "#8a9096" : "#aab0b6");
  for (let y = 165; y < SCENE_H; y += 13) rect(ctx, 150 + Math.round((y - 161) * 0.2), y, 1, 12, "#7d8288");
  // snowbanks along the drive
  for (let y = 162; y < SCENE_H; y += 2) {
    const t = (y - 161) / (SCENE_H - 161);
    rect(ctx, Math.round(64 - t * 30) - 6, y, 6, 2, "#ffffff");
    rect(ctx, Math.round(232 + t * 10), y, 5, 2, "#ffffff");
  }
  // bushes with snow by the porch, and snowy pines in the corners
  for (const x of [300, 316]) { rect(ctx, x - 7, 154, 14, 8, "#2f5a2c"); rect(ctx, x - 6, 153, 12, 2, SNOW); }
  for (const [x, by, sz] of [[22, 168, 34], [46, 170, 22], [364, 168, 32]] as const) {
    for (let k = 0; k < sz; k++) {
      const w = Math.round((k / sz) * sz * 0.45) + 1;
      rect(ctx, x - w, by - sz + k, w * 2, 1, k % 7 < 2 ? SNOW : k % 7 < 4 ? "#2f6b3a" : "#24533a");
    }
    rect(ctx, x - 1, by, 3, 4, "#5a3a24");
  }
  // soft shadow of the house on the snow
  rect(ctx, 52, 161, 292, 2, "rgba(110,135,175,0.25)");
  return c;
}

/** Draw the front of the house with twinkling eave lights and falling snow. */
export function drawHouseFront(ctx: Ctx, t: number) {
  if (!still) still = buildStill();
  ctx.drawImage(still, 0, 0);
  // twinkling Christmas lights along the eaves
  const cols = ["#ff4a3a", "#ffd23f", "#3ad16b", "#4ab3ff"];
  for (const [x1, x2, y] of [[86, 312, 58], [52, 344, 128]] as const) {
    for (let x = x1, i = 0; x < x2; x += 5, i++) {
      const on = (Math.floor(t / 400) + i) % 3 !== 0;
      rect(ctx, x, y + (i % 2), 2, 2, on ? cols[i % 4] : "#3a3a42");
      if (on) rect(ctx, x - 1, y + (i % 2) - 1, 4, 4, "rgba(255,240,200,0.12)");
    }
  }
  // falling snow
  for (let i = 0; i < 170; i++) {
    const speed = 0.01 + ((i * 37) % 100) / 6000;
    const x = Math.floor(((i * 97) % SCENE_W) + Math.sin(t / 900 + i) * 3);
    const y = Math.floor((((i * 53) % SCENE_H) + t * speed) % SCENE_H);
    rect(ctx, x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1, "#ffffff");
  }
}
