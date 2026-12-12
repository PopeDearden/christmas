// The front of the house at winter dusk, for the intro screen. Drawn in its own
// 384 × 216 art-pixel scene (scaled up crisply by the intro screen), from the
// user's photo: beige board-and-batten siding, two gables upstairs, a stone gable
// with a single garage door, a white double garage door, a porch with columns and
// a black front door — plus Christmas lights, a wreath, and lots of snow.
import { OUT, rect, rng, type Ctx } from "./draw";

export const SCENE_W = 384;
export const SCENE_H = 216;

const SIDING = "#b8ad97", SIDING_D = "#a49a85", BATTEN = "#c9bfa9", TRIM = "#f4f1ea";
const STONE = ["#d9d6cf", "#c4c0b7", "#e8e5df"];
const SNOW = "#eef3f8", SNOW_S = "#c9d6e3";

let still: HTMLCanvasElement | null = null;

function tri(ctx: Ctx, px: number, py: number, x1: number, x2: number, by: number, c: string) {
  // filled triangle: apex (px, py), base from x1 to x2 at y = by
  for (let y = py; y <= by; y++) {
    const t = (y - py) / (by - py);
    const l = Math.round(px + (x1 - px) * t), r = Math.round(px + (x2 - px) * t);
    rect(ctx, l, y, r - l + 1, 1, c);
  }
}

function windowBox(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x - 2, y - 2, w + 4, h + 4, TRIM);
  rect(ctx, x, y, w, h, "#f3c46a"); // warm light inside
  rect(ctx, x, y, w, Math.floor(h / 2), "#ffd98a");
  rect(ctx, x + Math.floor(w / 2), y, 1, h, TRIM); // mullions
  rect(ctx, x, y + Math.floor(h / 2), w, 1, TRIM);
  rect(ctx, x + 2, y + h - 5, w - 4, 3, "#c0392b"); // a little garland on the sill
}

function garageDoor(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x - 1, y - 1, w + 2, h + 1, OUT);
  rect(ctx, x, y, w, h, "#f1f1ee");
  for (let yy = y + 6; yy < y + h; yy += 7) rect(ctx, x, yy, w, 1, "#d6d6d1"); // panels
  for (let xx = x + 8; xx < x + w; xx += 8) rect(ctx, xx, y + 1, 1, 4, "#5a6470"); // window row
  rect(ctx, x + 1, y + 1, w - 2, 4, "#7d8a96");
}

function lantern(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 1, y - 1, 5, 8, "#1a1a1e");
  rect(ctx, x, y, 3, 6, "#ffd98a");
}

function buildStill(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SCENE_W;
  c.height = SCENE_H;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  // dusk sky
  const bands = ["#2b3f6b", "#34507e", "#41638f", "#5677a0", "#7290b3", "#93abc6", "#b5c6d8"];
  for (let i = 0; i < 150; i++) rect(ctx, 0, i, SCENE_W, 1, bands[Math.min(bands.length - 1, Math.floor((i / 150) * bands.length))]);
  const r = rng(12);
  for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * SCENE_W), Math.floor(r() * 60), 1, 1, "#e8eef8"); // stars
  // distant snowy hills + neighbours' roofs
  for (let x = 0; x < SCENE_W; x++) {
    const h = 132 + Math.round(Math.sin(x / 37) * 4 + Math.sin(x / 13) * 2);
    rect(ctx, x, h, 1, 150 - h, "#d6e1ec");
  }
  // snowy ground
  rect(ctx, 0, 148, SCENE_W, SCENE_H - 148, SNOW);
  for (let i = 0; i < 500; i++) rect(ctx, Math.floor(r() * SCENE_W), 148 + Math.floor(r() * 68), 2, 1, r() < 0.5 ? "#ffffff" : SNOW_S);

  // ---- upstairs block with two gables
  rect(ctx, 88, 40, 214, 62, SIDING);
  for (let x = 90; x < 300; x += 6) rect(ctx, x, 40, 1, 62, SIDING_D); // board-and-batten
  tri(ctx, 165, 12, 96, 234, 40, OUT); tri(ctx, 165, 14, 100, 230, 40, BATTEN); // big left gable
  for (let x = 104; x < 228; x += 5) rect(ctx, x, 22, 1, 18, SIDING_D);
  tri(ctx, 262, 26, 230, 294, 40, OUT); tri(ctx, 262, 28, 234, 290, 40, BATTEN); // smaller right gable
  // roofs: snow-covered, with eaves
  for (const [px, py, x1, x2] of [[165, 9, 92, 238], [262, 23, 226, 298]] as const) {
    for (let k = 0; k < 4; k++) tri(ctx, px, py + k, x1 + k, x2 - k, py + k + 2, k < 2 ? SNOW : "#d9e3ee");
  }
  rect(ctx, 80, 38, 230, 4, SNOW); rect(ctx, 80, 41, 230, 2, "#9aa6b4"); // upstairs eave
  // upstairs windows
  windowBox(ctx, 120, 54, 22, 28); windowBox(ctx, 172, 54, 22, 28);
  windowBox(ctx, 210, 58, 20, 24); windowBox(ctx, 252, 56, 22, 26); windowBox(ctx, 282, 58, 16, 24);

  // ---- main-floor roof line (snowy), wraps the whole front
  rect(ctx, 56, 100, 280, 10, "#3d4048");
  rect(ctx, 54, 98, 284, 6, SNOW); rect(ctx, 54, 104, 284, 1, SNOW_S);

  // ---- double garage
  rect(ctx, 64, 110, 110, 40, SIDING);
  for (let x = 66; x < 172; x += 6) rect(ctx, x, 110, 1, 40, SIDING_D);
  garageDoor(ctx, 74, 118, 92, 32);
  rect(ctx, 64, 140, 6, 10, STONE[1]); // stone wainscot at the corner
  // ---- stone gable with the single garage door
  tri(ctx, 205, 86, 168, 242, 112, OUT); tri(ctx, 205, 88, 172, 238, 112, STONE[0]);
  for (let k = 0; k < 3; k++) tri(ctx, 205, 84 + k, 166 + k, 244 - k, 86 + k, SNOW); // snow on its roof
  rect(ctx, 172, 110, 66, 40, STONE[0]);
  for (let y = 112; y < 150; y += 4) {
    for (let x = 172 + ((y / 4) % 2) * 5; x < 236; x += 10) rect(ctx, x, y, 9, 3, (x + y) % 3 ? STONE[1] : STONE[2]);
  }
  rect(ctx, 200, 96, 10, 7, TRIM); rect(ctx, 201, 97, 8, 5, "#cfcac0"); // gable vent
  garageDoor(ctx, 182, 120, 46, 30);
  // ---- porch: columns, black front door with a wreath, window, stone base
  rect(ctx, 238, 110, 94, 40, SIDING);
  for (let x = 240; x < 330; x += 6) rect(ctx, x, 110, 1, 40, SIDING_D);
  rect(ctx, 238, 138, 94, 12, STONE[0]);
  rect(ctx, 259, 115, 18, 35, TRIM); rect(ctx, 261, 117, 14, 33, "#1c1c22"); // door
  rect(ctx, 263, 119, 10, 8, "#5a6470"); // door glass
  rect(ctx, 248, 118, 8, 20, "#ffd98a"); rect(ctx, 280, 118, 8, 20, "#ffd98a"); // sidelights
  for (let a = 0; a < 16; a++) { // wreath
    const ang = (a / 16) * Math.PI * 2;
    rect(ctx, 268 + Math.round(Math.cos(ang) * 5), 132 + Math.round(Math.sin(ang) * 5), 2, 2, "#2f6b3a");
  }
  rect(ctx, 267, 136, 3, 2, "#c62828");
  windowBox(ctx, 294, 118, 26, 18);
  for (const x of [289, 326]) { rect(ctx, x, 106, 6, 44, TRIM); rect(ctx, x + 5, 106, 1, 44, "#d6d1c7"); } // columns
  // steps
  rect(ctx, 250, 150, 40, 3, "#bfbab0"); rect(ctx, 246, 153, 48, 3, "#cfcac0");
  // lanterns
  lantern(ctx, 68, 120); lantern(ctx, 170, 120); lantern(ctx, 176, 120); lantern(ctx, 233, 120);

  // ---- driveway + walkway (shoveled concrete)
  for (let y = 150; y < SCENE_H; y++) {
    const t = (y - 150) / (SCENE_H - 150);
    const l = Math.round(160 - t * 20), rr = Math.round(232 + t * 30);
    rect(ctx, l, y, rr - l, 1, y % 14 === 0 ? "#7d8288" : "#9aa0a6");
  }
  for (let y = 156; y < SCENE_H; y++) rect(ctx, 260 + Math.round((y - 156) * 0.2), y, 22, 1, y % 12 === 0 ? "#7d8288" : "#a7adb3");
  rect(ctx, 74, 150, 92, 4, "#9aa0a6"); // apron in front of the double garage
  // snowbanks along the drive
  for (let y = 152; y < SCENE_H; y += 3) { rect(ctx, 154 - Math.round((y - 150) * 0.3), y, 6, 3, "#ffffff"); }
  // bushes with snow by the porch, and a few pines
  for (const x of [296, 312, 340]) { rect(ctx, x - 6, 142, 12, 8, "#2f5a2c"); rect(ctx, x - 5, 141, 10, 2, SNOW); }
  for (const [x, by, sz] of [[22, 150, 26], [44, 152, 18], [362, 150, 24]] as const) {
    for (let k = 0; k < sz; k++) {
      const w = Math.round((k / sz) * sz * 0.5) + 1;
      rect(ctx, x - w, by - sz + k, w * 2, 1, k % 6 < 2 ? SNOW : "#2a5a34");
    }
    rect(ctx, x - 1, by, 3, 3, "#5a3a24");
  }
  return c;
}

/** Draw the front of the house with twinkling eave lights and falling snow. */
export function drawHouseFront(ctx: Ctx, t: number) {
  if (!still) still = buildStill();
  ctx.drawImage(still, 0, 0);
  // twinkling Christmas lights along both eaves
  const cols = ["#ff4a3a", "#ffd23f", "#3ad16b", "#4ab3ff"];
  for (const [x1, x2, y] of [[82, 308, 43], [56, 336, 106]] as const) {
    for (let x = x1, i = 0; x < x2; x += 6, i++) {
      const on = (Math.floor(t / 400) + i) % 3 !== 0;
      rect(ctx, x, y + (i % 2), 2, 2, on ? cols[i % 4] : "#3a3a42");
    }
  }
  // falling snow
  for (let i = 0; i < 160; i++) {
    const speed = 0.01 + ((i * 37) % 100) / 6000;
    const x = Math.floor(((i * 97) % SCENE_W) + Math.sin(t / 900 + i) * 3);
    const y = Math.floor((((i * 53) % SCENE_H) + t * speed) % SCENE_H);
    rect(ctx, x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1, "#ffffff");
  }
}
