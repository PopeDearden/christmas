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

  // Every coordinate below is measured from the user's photo (1024 px wide) and
  // scaled by 0.375 into this 384-px scene, so the proportions match the house.
  const G = 142; // ground line (photo y ≈ 378)
  // ================= upstairs =================
  lapSiding(ctx, 58, 46, 250, 36); // upper wall, photo x 155–820
  gableFace(ctx, 128, 18, 66, 190, 48, 81, true); // big left gable, peak at photo (342, 48)
  gableFace(ctx, 244, 36, 222, 266, 52, 81, true); // smaller right gable, peak at photo (650, 97)
  hipRoof(ctx, 52, 316, 38, 48);
  gableRoof(ctx, 128, 16, 62, 48, 5);
  gableRoof(ctx, 244, 34, 25, 52, 5);
  windowBox(ctx, 100, 53, 20, 24); windowBox(ctx, 141, 53, 20, 24); // under the big gable
  windowBox(ctx, 198, 57, 17, 19); // middle
  windowBox(ctx, 234, 57, 16, 19); // under the small gable
  windowBox(ctx, 271, 58, 18, 18); // right wing

  // ================= first floor =================
  lapSiding(ctx, 50, 92, 268, G - 92);
  hipRoof(ctx, 42, 328, 79, 89); // wraps the whole front, photo y 215–240
  // stone gable over the single garage door: peak photo (500, 180), base photo x 398–598
  for (let y = 70; y <= G; y++) {
    const t = Math.min(1, (y - 70) / 20);
    const l = Math.round(188 + (152 - 188) * t), rr = Math.round(188 + (222 - 188) * t);
    rect(ctx, l, y, rr - l + 1, 1, STONE[0]);
  }
  for (let y = 72; y < G; y += 4) { // ledgestone courses
    const t = Math.min(1, (y - 70) / 20);
    const l = Math.round(188 + (152 - 188) * t), rr = Math.round(188 + (222 - 188) * t);
    for (let x = l + ((y / 4) % 2) * 4; x < rr - 2; x += 8 + ((x * 7 + y) % 3)) rect(ctx, x, y, 6, 3, STONE[(x + y) % 4]);
  }
  gableRoof(ctx, 188, 68, 36, 90, 4);
  rect(ctx, 184, 76, 9, 7, TRIM); rect(ctx, 185, 77, 7, 5, "#d8d3c8"); // gable vent
  for (let yy = 78; yy < 82; yy += 2) rect(ctx, 185, yy, 7, 1, "#bdb8ad");
  garageDoor(ctx, 68, 100, 80, G - 100); // double, photo x 180–395
  garageDoor(ctx, 166, 101, 41, G - 101); // single, photo x 440–552
  rect(ctx, 50, 120, 8, G - 120, STONE[1]); rect(ctx, 150, 120, 6, G - 120, STONE[1]); // stone at the corners
  // porch (photo x 575–840): stone base, black door with sidelights, window, columns
  rect(ctx, 222, 119, 82, G - 119, STONE[0]);
  for (let x = 224; x < 302; x += 8) rect(ctx, x, 121 + (x % 3), 6, 3, STONE[1]);
  rect(ctx, 229, 95, 24, G - 95, TRIM);
  rect(ctx, 231, 97, 4, G - 97, GLASS); rect(ctx, 247, 97, 4, G - 97, GLASS); // sidelights
  rect(ctx, 236, 97, 10, G - 97, "#1c1c22"); rect(ctx, 237, 99, 8, 9, "#4a5664"); // door, photo x 620–660
  rect(ctx, 244, 116, 1, 2, "#c9a74a");
  for (let a = 0; a < 18; a++) { // wreath
    const ang = (a / 18) * Math.PI * 2;
    rect(ctx, 240 + Math.round(Math.cos(ang) * 4), 114 + Math.round(Math.sin(ang) * 4), 2, 2, a % 4 ? "#2f6b3a" : "#3f8a4a");
  }
  rect(ctx, 239, 118, 3, 2, "#c62828");
  windowBox(ctx, 270, 98, 20, 21); // porch window, photo x 720–772
  for (const x of [263, 306]) { // porch columns, photo x 700 and 815
    rect(ctx, x - 1, 90, 8, G - 90, OUT);
    rect(ctx, x, 90, 6, G - 91, TRIM);
    rect(ctx, x + 4, 90, 2, G - 91, TRIM_S);
  }
  rect(ctx, 226, G, 40, 3, "#c9c4ba"); rect(ctx, 222, G + 3, 48, 3, "#d6d1c7"); // steps
  lantern(ctx, 61, 106); lantern(ctx, 153, 106); lantern(ctx, 160, 106); lantern(ctx, 211, 106); lantern(ctx, 225, 104);

  // ================= yard (snowy, with the shoveled concrete walk down the middle) =================
  for (let y = G; y < SCENE_H; y++) { // driveway in front of the garages, mostly under snow
    const t = (y - G) / (SCENE_H - G);
    rect(ctx, Math.round(60 - t * 40), y, Math.round(150 + t * 40), 1, "#e9eef4");
  }
  for (let y = G + 1; y < SCENE_H; y++) { // concrete walk, photo x 390–690 at the bottom
    const t = (y - G) / (SCENE_H - G);
    const l = Math.round(160 - t * 14), rr = Math.round(226 + t * 34);
    rect(ctx, l, y, rr - l, 1, y % 14 === 0 ? "#6e747a" : "#8f959b");
  }
  for (let y = G + 3; y < SCENE_H; y += 14) rect(ctx, 196 + Math.round((y - G) * 0.25), y, 1, 13, "#6e747a");
  for (let y = G + 2; y < SCENE_H; y += 2) { // snow piled along the walk's edges
    const t = (y - G) / (SCENE_H - G);
    rect(ctx, Math.round(160 - t * 14) - 4, y, 4, 2, "#ffffff");
    rect(ctx, Math.round(226 + t * 34), y, 4, 2, "#ffffff");
  }
  for (const [x, by, sz] of [[18, 150, 30], [366, 150, 30]] as const) { // pines at the edges
    for (let k = 0; k < sz; k++) {
      const w = Math.round((k / sz) * sz * 0.45) + 1;
      rect(ctx, x - w, by - sz + k, w * 2, 1, k % 7 < 2 ? SNOW : k % 7 < 4 ? "#2f6b3a" : "#24533a");
    }
    rect(ctx, x - 1, by, 3, 4, "#5a3a24");
  }
  rect(ctx, 42, G, 286, 2, "rgba(110,135,175,0.25)");
  return c;
}

/** Draw the front of the house with twinkling eave lights and falling snow. */
export function drawHouseFront(ctx: Ctx, t: number) {
  if (!still) still = buildStill();
  ctx.drawImage(still, 0, 0);
  // twinkling Christmas lights along the eaves
  const cols = ["#ff4a3a", "#ffd23f", "#3ad16b", "#4ab3ff"];
  for (const [x1, x2, y] of [[54, 314, 50], [44, 326, 92]] as const) {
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
