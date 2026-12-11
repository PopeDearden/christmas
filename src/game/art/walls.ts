// Walls (with oblique face, trim and dark cap), back-wall windows with falling
// snow, and the doors.
import { windows, type Solid } from "../houseMap";
import { OUT, dither, hash, now, px, ramp, rect, type Ctx } from "./draw";
import { garlandSwag, wreath } from "./decor";

const CAP = "#4a3d3b";
const CAP_HI = "#5f504c";
const CAP_LO = "#3d3230";
const FACE = "#e9e5dd";
const FACE_STRIPE = "#e0dbd2";
const FACE_SHADE = "#c4beb5";
const TRIM = "#fbfaf6";
const TRIM_LO = "#d6d1c7";
const TRIM_SH = "#bdb6aa";
const SIDING = "#7f93aa";

type Box = { X: number; Y: number; W: number; H: number; L: number };

export const bounds = (s: Solid): Box => {
  const X = px(s.x), Y = px(s.y);
  return { X, Y, W: px(s.x + s.w) - X, H: px(s.y + s.h) - Y, L: px(s.height) };
};

/** Outer south walls are seen from outside, so they get siding. */
const isExterior = (s: Solid) =>
  s.w > s.h && (s.y >= 34 || (s.y >= 23.9 && s.x + s.w <= 31.1));

/** Dark wall-top cap with a lit leading edge and a little drywall texture. */
function cap(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x, y, w, h, CAP);
  if (h > 4) dither(ctx, x, y + h - 2, w, 2, CAP_LO);
  rect(ctx, x, y, w, 1, CAP_HI);
  if (w > 4) rect(ctx, x, y, 1, h, CAP_HI);
}

/** A plain wall face: wallpaper with chair rail, wainscot and baseboard, or siding outside. */
export function wallFace(ctx: Ctx, x: number, y: number, w: number, h: number, exterior: boolean) {
  if (exterior) {
    const [deep, dark, , light, hi] = ramp(SIDING);
    rect(ctx, x, y, w, h, SIDING);
    // lap siding: each board shades from lit top to shadowed overlap
    for (let yy = y; yy < y + h - 5; yy += 6) {
      rect(ctx, x, yy, w, 1, deep);
      rect(ctx, x, yy + 1, w, 1, light);
      rect(ctx, x, yy + 4, w, 1, dark);
      for (let xx = x + ((yy >> 1) % 7); xx < x + w; xx += 23) rect(ctx, xx, yy + 2, 6, 1, hi); // weathered streaks
    }
    // stone foundation with a ledge of snow
    const fy = y + h - 5;
    rect(ctx, x, fy, w, 5, "#857f7a");
    for (let xx = x; xx < x + w; xx += 7) rect(ctx, xx, fy + 1, 1, 4, "#69635f");
    rect(ctx, x, fy + 3, w, 1, "#77716c");
    rect(ctx, x, fy - 1, w, 2, "#f1f6fb");
    rect(ctx, x, fy + 1, w, 1, "#c7d4e3");
    return;
  }
  rect(ctx, x, y, w, h, FACE);
  const tall = h >= 24;
  const railY = y + h - (tall ? 16 : 9);
  // wallpaper: fine pinstripes with a tiny dotted motif
  for (let xx = x + 3; xx < x + w; xx += 8) {
    rect(ctx, xx, y + 2, 1, railY - y - 2, FACE_STRIPE);
    if (tall) for (let yy = y + 6; yy < railY - 2; yy += 8) rect(ctx, xx + 4, yy, 1, 1, FACE_STRIPE);
  }
  // shadow under the cap
  rect(ctx, x, y, w, 1, FACE_SHADE);
  dither(ctx, x, y + 1, w, 2, FACE_SHADE);
  // chair rail
  rect(ctx, x, railY, w, 1, "#ffffff");
  rect(ctx, x, railY + 1, w, 1, TRIM);
  rect(ctx, x, railY + 2, w, 1, TRIM_SH);
  // beadboard wainscot below the rail
  rect(ctx, x, railY + 3, w, y + h - railY - 3, "#f1eee8");
  for (let xx = x + 2; xx < x + w; xx += 5) {
    rect(ctx, xx, railY + 3, 1, y + h - railY - 3, "#dcd7ce");
    rect(ctx, xx + 1, railY + 3, 1, y + h - railY - 3, "#fbfaf7");
  }
  // baseboard
  const bh = tall ? 6 : 4;
  rect(ctx, x, y + h - bh, w, 1, TRIM_SH);
  rect(ctx, x, y + h - bh + 1, w, 1, "#ffffff");
  rect(ctx, x, y + h - bh + 2, w, bh - 3, TRIM);
  rect(ctx, x, y + h - 1, w, 1, TRIM_LO);
}

export function drawWall(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  cap(ctx, X + 1, Y - L + 1, W - 2, H - 1);
  wallFace(ctx, X + 1, Y + H - L, W - 2, L - 1, isExterior(s));
  if (s.y === 0 && s.w > s.h) backWallDetails(ctx, X, Y + H - L, L);
}

/** Windows, patio door and garland along the back (top) wall face. */
function backWallDetails(ctx: Ctx, _x: number, faceY: number, L: number) {
  const t = now();
  for (const win of windows) {
    const wx = px(win.x), ww = px(win.x + win.w) - wx;
    const patio = win.w >= 7;
    const top = faceY + 5, bottom = patio ? faceY + L - 3 : faceY + L - 19;
    windowGlass(ctx, wx, top, ww, bottom - top, t, patio);
  }
  garlandSwag(ctx, px(0.6), faceY + 1, px(16) - px(0.6), t);
}

const SKY = ["#0f1a33", "#14213d", "#1b2b4e", "#22365e", "#2b4470", "#36527f"];

function windowGlass(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, patio: boolean) {
  // frame: outline, white casing with a lit top/left and shaded bottom/right
  rect(ctx, x - 3, y - 3, w + 6, h + 6, OUT);
  rect(ctx, x - 2, y - 2, w + 4, h + 4, TRIM);
  rect(ctx, x - 2, y - 2, w + 4, 1, "#ffffff");
  rect(ctx, x + w + 1, y - 1, 1, h + 3, TRIM_LO);
  rect(ctx, x - 1, y + h + 1, w + 2, 1, TRIM_LO);
  rect(ctx, x, y, w, h, OUT);
  const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2;
  // night sky: banded gradient with dithered seams
  const nb = SKY.length;
  for (let i = 0; i < gh; i++) {
    const f = (i / gh) * nb;
    const b = Math.min(nb - 1, Math.floor(f));
    rect(ctx, gx, gy + i, gw, 1, SKY[b]);
    if (b < nb - 1 && f - b > 0.6) dither(ctx, gx, gy + i, gw, 1, SKY[b + 1], i & 1);
  }
  // stars
  for (let i = 0; i < gw / 5; i++) {
    const sx = gx + Math.floor(hash(x * 3 + i) * gw), sy = gy + Math.floor(hash(x + i * 11) * gh * 0.45);
    const tw = Math.sin(t / 500 + i * 1.7) > 0.4;
    rect(ctx, sx, sy, 1, 1, tw ? "#ffffff" : "#8fa3c8");
  }
  // moon in the big patio door
  if (patio) {
    const mx = gx + Math.floor(gw * 0.72), my = gy + 6;
    rect(ctx, mx - 2, my - 3, 5, 7, "#f6f1d8"); rect(ctx, mx - 3, my - 2, 7, 5, "#f6f1d8");
    rect(ctx, mx, my - 1, 2, 2, "#ddd6b8"); rect(ctx, mx - 2, my + 1, 1, 1, "#ddd6b8");
  }
  // two layers of distant snowy pines
  const ground = gy + gh - 4;
  const trees = (step: number, minH: number, varH: number, col: string, snow: string, seed: number) => {
    for (let i = -2; i < gw; i += step) {
      const th = minH + Math.floor(hash(x + i * 1.3 + seed) * varH);
      const tx = gx + i + Math.floor(hash(i + seed) * 3);
      for (let k = 0; k < th; k++) {
        const half = Math.floor((k / th) * (step * 0.45 + 1));
        const lx = Math.max(gx, tx - half), rx = Math.min(gx + gw, tx + half + 1);
        rect(ctx, lx, ground - th + k, rx - lx, 1, col);
        if (k % 3 === 1 && half > 0 && tx - half >= gx) rect(ctx, tx - half, ground - th + k, 1, 1, snow);
      }
    }
  };
  trees(7, 4, 5, "#2a4166", "#5f7aa0", 3);
  trees(9, 6, 7, "#162a44", "#8aa2c4", 7);
  rect(ctx, gx, ground, gw, 4, "#cfdced");
  rect(ctx, gx, ground, gw, 1, "#e8f0f8");
  dither(ctx, gx, ground + 2, gw, 2, "#b3c5dc");
  // falling snow
  const n = Math.max(6, Math.floor((gw * gh) / 22));
  for (let i = 0; i < n; i++) {
    const sp = 0.006 + hash(i + x) * 0.01;
    const fy = Math.floor((hash(i * 3 + x) * gh + t * sp) % (gh - 3));
    const fx = Math.floor((hash(i * 7 + x) * gw + Math.sin(t / 900 + i) * 2 + gw) % gw);
    rect(ctx, gx + fx, gy + fy, 1, 1, i % 4 ? "#dfe9f6" : "#ffffff");
  }
  // snow drifted into the bottom corners of the panes
  rect(ctx, gx, gy + gh - 2, 5, 2, "#f1f6fb"); rect(ctx, gx, gy + gh - 3, 2, 1, "#f1f6fb");
  rect(ctx, gx + gw - 4, gy + gh - 2, 4, 2, "#f1f6fb");
  // glass reflections: two diagonal streaks
  ctx.fillStyle = "rgba(255,255,255,0.13)";
  for (let k = 0; k < Math.min(gh, 14); k++) {
    ctx.fillRect(gx + 3 + k, gy + 2 + Math.min(gh, 14) - k, 3, 1);
    ctx.fillRect(gx + 9 + k, gy + 2 + Math.min(gh, 14) - k, 1, 1);
  }
  // mullions
  if (patio) {
    const mid = gx + Math.floor(gw / 2);
    rect(ctx, mid - 2, gy, 4, gh, TRIM);
    rect(ctx, mid - 2, gy, 1, gh, OUT);
    rect(ctx, mid + 1, gy, 1, gh, TRIM_LO);
    rect(ctx, mid - 6, gy + Math.floor(gh / 2) - 2, 2, 5, OUT); // handles
    rect(ctx, mid - 6, gy + Math.floor(gh / 2) - 2, 1, 4, "#c9c3b6");
    rect(ctx, mid + 4, gy + Math.floor(gh / 2) - 2, 2, 5, OUT);
    rect(ctx, mid + 5, gy + Math.floor(gh / 2) - 2, 1, 4, "#c9c3b6");
  } else {
    const mx = gx + Math.floor(gw / 2), my = gy + Math.floor(gh / 2);
    rect(ctx, mx - 1, gy, 2, gh, TRIM);
    rect(ctx, mx, gy, 1, gh, TRIM_LO);
    rect(ctx, gx, my - 1, gw, 2, TRIM);
    rect(ctx, gx, my, gw, 1, TRIM_LO);
    // sill
    rect(ctx, x - 5, y + h + 2, w + 10, 4, OUT);
    rect(ctx, x - 4, y + h + 2, w + 8, 1, "#ffffff");
    rect(ctx, x - 4, y + h + 3, w + 8, 1, TRIM);
    rect(ctx, x - 4, y + h + 4, w + 8, 1, TRIM_SH);
  }
}

/** Six-panel door leaf: raised panels with lit/shaded bevels. */
function panelDoor(ctx: Ctx, dx: number, dy: number, dw: number, dh: number, base: string, topPanels = true) {
  const [deep, dark, , light, hi] = ramp(base);
  rect(ctx, dx - 1, dy - 1, dw + 2, dh + 1, OUT);
  rect(ctx, dx, dy, dw, dh, base);
  rect(ctx, dx, dy, 1, dh, light);
  rect(ctx, dx + dw - 1, dy, 1, dh, dark);
  const pw = Math.floor((dw - 6) / 2);
  const rows = topPanels ? [[0.08, 0.22], [0.36, 0.3], [0.72, 0.22]] : [[0.36, 0.3], [0.72, 0.22]];
  for (const [fy, fh] of rows) {
    for (const px0 of [dx + 2, dx + dw - 2 - pw]) {
      const py = dy + Math.floor(dh * fy), ph = Math.max(3, Math.floor(dh * fh));
      rect(ctx, px0, py, pw, ph, dark);
      rect(ctx, px0 + 1, py + 1, pw - 1, ph - 1, light);
      rect(ctx, px0 + 1, py + 1, pw - 2, ph - 2, base);
      rect(ctx, px0 + 1, py + ph - 1, pw - 1, 1, deep);
      rect(ctx, px0 + 2, py + 2, 1, ph - 4, hi);
    }
  }
}

/** Front door in the south wall: red door with sidelight trim, wreath and brass hardware. */
export function drawFrontDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  cap(ctx, X + 1, Y - L + 1, W - 2, H - 1);
  const fy = Y + H - L;
  // casing
  rect(ctx, X + 1, fy, W - 2, L - 1, TRIM);
  rect(ctx, X + 1, fy, W - 2, 1, "#ffffff");
  rect(ctx, X + 1, fy + 1, 2, L - 2, TRIM_LO);
  rect(ctx, X + W - 3, fy + 1, 2, L - 2, TRIM_LO);
  const dx = X + 6, dw = W - 12, dy = fy + 3, dh = L - 4;
  panelDoor(ctx, dx, dy, dw, dh, "#9b2226");
  // brass kick plate, knob and deadbolt
  rect(ctx, dx + 1, dy + dh - 4, dw - 2, 3, "#c9a74a");
  rect(ctx, dx + 1, dy + dh - 4, dw - 2, 1, "#f0d68a");
  rect(ctx, dx + dw - 5, dy + Math.floor(dh * 0.55), 3, 3, OUT);
  rect(ctx, dx + dw - 5, dy + Math.floor(dh * 0.55), 2, 2, "#f0d68a");
  rect(ctx, dx + dw - 4, dy + Math.floor(dh * 0.45), 2, 2, "#c9a74a");
  // threshold
  rect(ctx, X + 4, Y + H - 2, W - 8, 1, "#b9a77d");
  wreath(ctx, dx + Math.floor(dw / 2), dy + 9);
}

/** Plain white interior door out to the garage. */
export function drawGarageDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  cap(ctx, X + 1, Y - L + 1, W - 2, H - 1);
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, W - 2, L - 1, "#d9d4ca"); // casing
  rect(ctx, X + 1, fy, W - 2, 1, "#ece8e0");
  const dx = X + 5, dw = W - 10, dy = fy + 3, dh = L - 4;
  panelDoor(ctx, dx, dy, dw, dh, "#f1efe8");
  // lever + deadbolt
  rect(ctx, dx + dw - 7, dy + Math.floor(dh * 0.5), 5, 2, OUT);
  rect(ctx, dx + dw - 6, dy + Math.floor(dh * 0.5), 4, 1, "#b8b8b8");
  rect(ctx, dx + dw - 4, dy + Math.floor(dh * 0.4), 2, 2, "#9a9a9a");
}

/** Open glass French door leaf (office). */
export function drawGlassDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, TRIM);
  rect(ctx, X + 1, Y - L + 1, W - 2, 1, "#ffffff");
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, W - 2, L - 1, TRIM);
  rect(ctx, X + 1, fy, 1, L - 1, "#ffffff");
  rect(ctx, X + W - 2, fy, 1, L - 1, TRIM_LO);
  const cols = 3, rows = 5;
  const pw = Math.floor((W - 6) / cols), ph = Math.floor((L - 8) / rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx = X + 3 + c * pw + 1, gy = fy + 3 + r * ph;
      rect(ctx, gx - 1, gy - 1, pw, ph, TRIM_SH);
      rect(ctx, gx, gy, pw - 2, ph - 2, "#9cc4da");
      rect(ctx, gx, gy + ph - 4, pw - 2, 2, "#86b0c9");
      rect(ctx, gx, gy, pw - 2, 1, "#cbe5f2");
      rect(ctx, gx + 1 + ((r + c) % 3), gy + 1, 1, ph - 4, "#e3f3fa"); // glint
    }
  }
  rect(ctx, X + 1, fy + L - 5, W - 2, 3, "#ece8df"); // bottom rail
  rect(ctx, X + W - 4, fy + Math.floor(L / 2), 2, 4, OUT);
  rect(ctx, X + W - 4, fy + Math.floor(L / 2), 1, 3, "#e0bf5c");
}

/** The two closed coat closets: a block of wall with doors facing the entry. */
export function drawClosets(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  cap(ctx, X + 1, Y - L + 1, W - 2, H - 1);
  // faint ceiling-joist texture so the big cap isn't a flat blob
  for (let yy = Y - L + 8; yy < Y - L + H - 4; yy += 12) {
    rect(ctx, X + 3, yy, W - 6, 1, "#433735");
    rect(ctx, X + 3, yy + 1, W - 6, 1, "#524441");
  }
  // the two closet doors seen edge-on along the entry side
  for (const d of [0.12, 0.55]) {
    const dy = Y - L + Math.floor(H * d), dh = Math.floor(H * 0.32);
    rect(ctx, X + W - 9, dy - 1, 8, dh + 2, OUT);
    rect(ctx, X + W - 8, dy, 7, dh, TRIM);
    rect(ctx, X + W - 7, dy + 1, 5, dh - 2, "#e4dfd6");
    rect(ctx, X + W - 7, dy + 1, 5, 1, "#ffffff");
    rect(ctx, X + W - 3, dy + 1, 1, dh - 2, TRIM_SH);
    rect(ctx, X + W - 7, dy + Math.floor(dh / 2), 2, 3, "#c9a74a");
  }
  wallFace(ctx, X + 1, Y + H - L, W - 2, L - 1, true);
}

/**
 * Pantry in the kitchen's back-right corner. The block fills the footprint, but
 * its kitchen side is a diagonal wall (from the oven's corner up to the counter)
 * holding a white door that faces back into the kitchen.
 */
export function drawPantry(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  const cw = px(1.8), ch = px(2.2); // diagonal runs (X, Y+ch) -> (X+cw, Y)
  const diag = (col: number) => Y + ch * (1 - Math.min(1, Math.max(0, (col - X) / cw)));
  // ceiling cap, chamfered on the kitchen corner
  for (let col = X; col < X + W; col++) {
    const top = Math.round(diag(col)) - L;
    rect(ctx, col, top, 1, Y + H - L - top, col === X + W - 1 ? OUT : CAP);
    rect(ctx, col, top, 1, 1, OUT);
  }
  rect(ctx, X, Y - L, W, 1, OUT);
  for (let yy = Y - L + 8; yy < Y + H - L - 4; yy += 12) {
    const lx = yy - (Y - L) < ch ? Math.round(X + cw * (1 - (yy - (Y - L)) / ch)) + 2 : X + 2;
    rect(ctx, lx, yy, X + W - 2 - lx, 1, "#433735");
  }
  // plain south face toward the stairs
  rect(ctx, X, Y + H - L, W, L, OUT);
  wallFace(ctx, X + 1, Y + H - L, W - 2, L - 1, false);
  // the diagonal face, drawn column by column as a sheared panel
  const door = ramp("#f1efe8");
  for (let col = X; col < X + cw; col++) {
    const u = (col - X) / cw; // 0 at the oven end, 1 at the counter end
    const bot = Math.round(diag(col)), top = bot - L;
    rect(ctx, col, top, 1, L + 1, OUT);
    if (col === X) continue;
    rect(ctx, col, top + 1, 1, L - 1, TRIM); // casing
    rect(ctx, col, top + 1, 1, 1, "#ffffff");
    if (u < 0.12 || u > 0.9) continue;
    const dt = top + 3, db = bot - 1;
    rect(ctx, col, dt - 1, 1, 1, OUT);
    rect(ctx, col, dt, 1, db - dt, u < 0.2 ? door[3] : u > 0.82 ? door[1] : door[2]);
    // two raised panels
    for (const [a, b] of [[0.1, 0.42], [0.52, 0.9]]) {
      const pt = dt + Math.floor((db - dt) * a), pb = dt + Math.floor((db - dt) * b);
      if (u > 0.22 && u < 0.8) {
        rect(ctx, col, pt, 1, 1, door[1]);
        rect(ctx, col, pt + 1, 1, pb - pt - 1, u < 0.28 ? door[3] : u > 0.74 ? door[1] : door[2]);
        rect(ctx, col, pb, 1, 1, door[0]);
      }
    }
  }
  // brass knob near the oven side and a little hand-lettered sign
  const kx = X + Math.floor(cw * 0.22), ky = Math.round(diag(kx)) - Math.floor(L * 0.48);
  rect(ctx, kx - 1, ky - 1, 3, 3, OUT);
  rect(ctx, kx, ky, 2, 2, "#e0bf5c");
  rect(ctx, kx, ky, 1, 1, "#fff0b0");
  const sx = X + Math.floor(cw * 0.5), sy = Math.round(diag(sx)) - L + 7;
  rect(ctx, sx - 4, sy - 2, 9, 5, OUT);
  rect(ctx, sx - 3, sy - 1, 7, 3, "#a8773f");
  rect(ctx, sx - 2, sy, 5, 1, "#f4e6c8");
  // a sprig of holly over the door
  rect(ctx, sx - 3, sy - 5, 3, 2, "#2f6b3a"); rect(ctx, sx + 1, sy - 6, 3, 2, "#2f6b3a");
  rect(ctx, sx, sy - 4, 2, 2, "#c0392b");
  // floor-line shadow on the kitchen side
  for (let col = X; col < X + cw; col++) rect(ctx, col, Math.round(diag(col)) + 1, 1, 2, "rgba(60,35,20,0.18)");
}
