// Walls (with oblique face, trim and dark cap), back-wall windows with falling
// snow, and the doors.
import { windows, type Solid } from "../houseMap";
import { OUT, hash, now, px, rect, type Ctx } from "./draw";
import { garlandSwag, wreath } from "./decor";

const CAP = "#4a3d3b";
const CAP_HI = "#5f504c";
const FACE = "#e7e4df";
const FACE_STRIPE = "#dedad3";
const FACE_SHADE = "#c4beb5";
const BASE = "#fbfaf6";
const SIDING = "#7f93aa";
const SIDING_LINE = "#6b7f96";

type Box = { X: number; Y: number; W: number; H: number; L: number };

export const bounds = (s: Solid): Box => {
  const X = px(s.x), Y = px(s.y);
  return { X, Y, W: px(s.x + s.w) - X, H: px(s.y + s.h) - Y, L: px(s.height) };
};

/** Outer south walls are seen from outside, so they get siding. */
const isExterior = (s: Solid) =>
  s.exterior ?? (s.w > s.h && (s.y >= 34 || (s.y >= 23.9 && s.x + s.w <= 31.1)));

const CLOTHES = ["#a8282b", "#2e5e8c", "#2f6b3a", "#e8e2d4", "#6b3d7a", "#d9b25c", "#1f3a52", "#c0632a", "#7d7670"];

/** Garments hanging from a rod, seen from above; `axis` is the direction the rod runs. */
export function hangingClothes(ctx: Ctx, x: number, y: number, w: number, h: number, axis: "x" | "y", seed: number) {
  rect(ctx, x, y, w, h, "#3a302d"); // closet floor in shadow
  if (axis === "y") {
    const rx = x + Math.floor(w / 2);
    for (let yy = y + 1, i = 0; yy < y + h - 1; yy += 2, i++) {
      const c = CLOTHES[Math.floor(hash(seed + i) * CLOTHES.length)];
      const len = Math.floor(w * 0.35) + Math.floor(hash(seed + i * 3) * 3);
      rect(ctx, rx - len, yy, len * 2, 2, c);
      rect(ctx, rx - len, yy + 1, len * 2, 1, "rgba(0,0,0,0.2)");
    }
    rect(ctx, rx, y, 1, h, "#b9b2a5"); // rod
  } else {
    const ry = y + Math.floor(h / 2);
    for (let xx = x + 1, i = 0; xx < x + w - 1; xx += 2, i++) {
      const c = CLOTHES[Math.floor(hash(seed + i) * CLOTHES.length)];
      const len = Math.floor(h * 0.35) + Math.floor(hash(seed + i * 3) * 2);
      rect(ctx, xx, ry - len, 2, len * 2, c);
      rect(ctx, xx + 1, ry - len, 1, len * 2, "rgba(0,0,0,0.2)");
    }
    rect(ctx, x, ry, w, 1, "#b9b2a5"); // rod
  }
}

let texTile: HTMLCanvasElement | null = null;
let texPattern: CanvasPattern | null = null;
function texturedPattern(ctx: Ctx): CanvasPattern {
  if (!texTile) {
    texTile = document.createElement("canvas");
    texTile.width = 32;
    texTile.height = 32;
    const g = texTile.getContext("2d")!;
    g.fillStyle = "#f4f3ef";
    g.fillRect(0, 0, 32, 32);
    for (let yy = 0; yy < 32; yy++) {
      for (let xx = 0; xx < 32; xx++) {
        const n = hash(xx * 13 + yy * 7);
        if (n < 0.12 || n > 0.94) {
          g.fillStyle = n < 0.12 ? "#e6e4de" : "#ffffff";
          g.fillRect(xx, yy, 1, 1);
        }
      }
    }
  }
  if (!texPattern) texPattern = ctx.createPattern(texTile, "repeat")!;
  return texPattern;
}

/** A plain wall face: wallpaper with baseboard, or siding outside. */
export function wallFace(
  ctx: Ctx, x: number, y: number, w: number, h: number, exterior: boolean, finish: Solid["finish"] = "wallpaper",
) {
  if (exterior) {
    rect(ctx, x, y, w, h, SIDING);
    for (let yy = y + 2; yy < y + h - 3; yy += 3) rect(ctx, x, yy, w, 1, SIDING_LINE);
    rect(ctx, x, y + h - 3, w, 3, "#8b8580");
    rect(ctx, x, y + h - 3, w, 1, "#a19b95");
    return;
  }
  if (finish === "textured") {
    // plain white with a soft orange-peel texture (pre-rendered tile, repeated)
    ctx.fillStyle = texturedPattern(ctx);
    ctx.fillRect(x, y, w, h);
    rect(ctx, x, y, w, 1, FACE_SHADE);
    rect(ctx, x, y + h - 3, w, 3, BASE);
    rect(ctx, x, y + h - 3, w, 1, "#d6d1c7");
    return;
  }
  rect(ctx, x, y, w, h, FACE);
  for (let xx = x + 2; xx < x + w; xx += 4) rect(ctx, xx, y + 1, 1, h - 8, FACE_STRIPE);
  rect(ctx, x, y, w, 1, FACE_SHADE); // shadow under the cap
  rect(ctx, x, y + h - 7, w, 1, "#f6f4f0"); // chair rail
  rect(ctx, x, y + h - 6, w, 1, FACE_SHADE);
  rect(ctx, x, y + h - 3, w, 3, BASE); // baseboard
  rect(ctx, x, y + h - 3, w, 1, "#d6d1c7");
}

export function drawWall(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, CAP);
  rect(ctx, X + 1, Y - L + 1, W - 2, 1, CAP_HI);
  wallFace(ctx, X + 1, Y + H - L, W - 2, L - 1, isExterior(s), s.finish);
  if (s.y === 0 && s.w > s.h) backWallDetails(ctx, X, Y + H - L, L);
  if (s.windows) {
    const t = now(), faceY = Y + H - L;
    for (const win of s.windows) {
      const wx = px(win.x), ww = px(win.x + win.w) - wx;
      // low cut-away walls get a short pane; full-height walls a proper window
      const top = faceY + 2, bottom = L < 14 ? faceY + L - 3 : faceY + L - 7;
      windowGlass(ctx, wx, top, ww, bottom - top, t, false);
    }
  }
}

/** Windows, patio door and garland along the back (top) wall face. */
function backWallDetails(ctx: Ctx, _x: number, faceY: number, L: number) {
  const t = now();
  for (const win of windows) {
    const wx = px(win.x), ww = px(win.x + win.w) - wx;
    const patio = win.w >= 7;
    const top = faceY + 2, bottom = patio ? faceY + L - 2 : faceY + L - 7;
    windowGlass(ctx, wx, top, ww, bottom - top, t, patio);
  }
  garlandSwag(ctx, px(0.6), faceY + 1, px(16) - px(0.6), t);
}

function windowGlass(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, patio: boolean) {
  // frame
  rect(ctx, x - 1, y - 1, w + 2, h + 2, OUT);
  rect(ctx, x, y, w, h, "#fbfaf6");
  const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2;
  // night sky gradient in bands
  const bands = ["#14213d", "#1b2b4e", "#22365e", "#2b4470"];
  for (let i = 0; i < gh; i++) rect(ctx, gx, gy + i, gw, 1, bands[Math.min(3, Math.floor((i / gh) * 4))]);
  // distant snowy trees + snow ground
  for (let i = 0; i < gw; i += 5) {
    const th = 2 + Math.floor(hash(x + i) * 4);
    rect(ctx, gx + i + 1, gy + gh - 2 - th, 2, th, "#16324a");
    rect(ctx, gx + i, gy + gh - 3 - Math.floor(th / 2), 4, 1, "#16324a");
  }
  rect(ctx, gx, gy + gh - 2, gw, 2, "#cfdced");
  // falling snow
  const n = Math.max(4, Math.floor((gw * gh) / 10));
  for (let i = 0; i < n; i++) {
    const sp = 0.006 + hash(i + x) * 0.01;
    const fy = Math.floor((hash(i * 3 + x) * gh + t * sp) % (gh - 2));
    const fx = Math.floor((hash(i * 7 + x) * gw + Math.sin(t / 900 + i) * 1.5 + gw) % gw);
    rect(ctx, gx + fx, gy + fy, 1, 1, "#ffffff");
  }
  // mullions + glare
  if (patio) {
    const mid = gx + Math.floor(gw / 2);
    rect(ctx, mid - 1, gy, 2, gh, "#fbfaf6");
    rect(ctx, mid - 4, gy + Math.floor(gh / 2), 2, 2, "#b8b2a6"); // handles
    rect(ctx, mid + 2, gy + Math.floor(gh / 2), 2, 2, "#b8b2a6");
  } else {
    rect(ctx, gx + Math.floor(gw / 2), gy, 1, gh, "#fbfaf6");
    rect(ctx, gx, gy + Math.floor(gh / 2), gw, 1, "#fbfaf6");
    // sill
    rect(ctx, x - 2, y + h, w + 4, 2, OUT);
    rect(ctx, x - 1, y + h, w + 2, 1, "#fbfaf6");
  }
  rect(ctx, gx + 1, gy + 1, 1, 3, "rgba(255,255,255,0.35)");
  rect(ctx, gx + 2, gy + 1, 1, 1, "rgba(255,255,255,0.35)");
}

/** Front door in the south wall: red door with a wreath. */
export function drawFrontDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, CAP);
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, W - 2, L - 1, "#f4f1ea"); // trim
  const dx = X + 3, dw = W - 6, dy = fy + 1, dh = L - 2;
  rect(ctx, dx - 1, dy, dw + 2, dh, OUT);
  rect(ctx, dx, dy + 1, dw, dh - 1, "#9b2226");
  rect(ctx, dx, dy + 1, 1, dh - 1, "#b8343a");
  // panels
  rect(ctx, dx + 2, dy + 3, dw / 2 - 3, 5, "#7f1b1f");
  rect(ctx, dx + dw / 2 + 1, dy + 3, dw / 2 - 3, 5, "#7f1b1f");
  rect(ctx, dx + 2, dy + 11, dw / 2 - 3, dh - 13, "#7f1b1f");
  rect(ctx, dx + dw / 2 + 1, dy + 11, dw / 2 - 3, dh - 13, "#7f1b1f");
  rect(ctx, dx + dw - 3, dy + 10, 2, 2, "#e0b84c"); // knob
  wreath(ctx, dx + Math.floor(dw / 2), dy + 6);
}

/** Plain white interior door out to the garage. */
export function drawGarageDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, CAP);
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, W - 2, L - 1, "#d9d4ca"); // trim
  const dx = X + 3, dw = W - 6, dy = fy + 1, dh = L - 2;
  rect(ctx, dx - 1, dy, dw + 2, dh, OUT);
  rect(ctx, dx, dy + 1, dw, dh - 1, "#f4f2ec");
  rect(ctx, dx, dy + 1, 1, dh - 1, "#ffffff");
  rect(ctx, dx + dw - 1, dy + 1, 1, dh - 1, "#d6d1c6");
  rect(ctx, dx + dw - 4, dy + 10, 2, 2, "#9a9a9a"); // lever
  rect(ctx, dx + dw - 4, dy + 7, 2, 1, "#9a9a9a"); // deadbolt
}

/** Open glass French door leaf (office). */
export function drawGlassDoor(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, "#f4f1ea");
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, W - 2, L - 1, "#f4f1ea");
  const cols = 3, rows = 4;
  const pw = Math.floor((W - 4) / cols), ph = Math.floor((L - 4) / rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx = X + 2 + c * pw + 1, gy = fy + 2 + r * ph;
      rect(ctx, gx, gy, pw - 1, ph - 1, "#a9cde0");
      rect(ctx, gx, gy, 1, ph - 1, "#d6ecf5");
    }
  }
  rect(ctx, X + W - 3, fy + Math.floor(L / 2), 1, 2, "#c9a74a");
}

/** The two closed coat closets: a block of wall with doors facing the entry. */
export function drawClosets(ctx: Ctx, s: Solid, side: "E" | "W" | "N" = "E", exterior = true) {
  const finish = s.finish;
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, CAP);
  rect(ctx, X + 1, Y - L + 1, W - 2, 1, CAP_HI);
  if (s.finish === "textured") {
    // upstairs: roof cut away so you can see clothes hanging on the rod
    hangingClothes(ctx, X + 2, Y - L + 2, W - 4, H - 3, side === "N" ? "x" : "y", s.x * 7 + s.y);
  } else {
    // faint ceiling-joist texture so the big cap isn't a flat blob
    for (let yy = Y - L + 4; yy < Y - L + H - 2; yy += 6) rect(ctx, X + 2, yy, W - 4, 1, "#433735");
  }
  // closet doors seen from above along the side they open from
  if (side === "N") {
    for (const d of [0.1, 0.55]) {
      const dx = X + Math.floor(W * d), dw = Math.floor(W * 0.35);
      rect(ctx, dx, Y - L + 1, dw, 4, "#f4f1ea");
      rect(ctx, dx + 1, Y - L + 2, dw - 2, 2, "#ddd8cf");
      rect(ctx, dx + Math.floor(dw / 2), Y - L + 2, 2, 1, "#c9a74a");
    }
  } else {
    const ex = side === "E" ? X + W - 5 : X + 1;
    for (const d of [0.15, 0.55]) {
      const dy = Y - L + Math.floor(H * d);
      rect(ctx, ex, dy, 4, Math.floor(H * 0.3), "#f4f1ea");
      rect(ctx, ex + 1, dy + 1, 2, Math.floor(H * 0.3) - 2, "#ddd8cf");
      rect(ctx, ex + 1, dy + Math.floor(H * 0.15), 1, 2, "#c9a74a");
    }
  }
  wallFace(ctx, X + 1, Y + H - L, W - 2, L - 1, exterior, finish);
}

/**
 * Wall along a diagonal center line, drawn one pixel column at a time: the dark
 * cap lifted by the wall height, and the visible face below it. As a door it
 * gets a white panel with a frame and knob.
 */
export function drawDiagWall(ctx: Ctx, s: Solid, door: boolean) {
  const l = s.line!;
  const L = px(s.height), half = px(0.25);
  let ax = px(l.x1), ay = px(l.y1), bx = px(l.x2), by = px(l.y2);
  if (ax > bx) [ax, ay, bx, by] = [bx, by, ax, ay];
  const n = bx - ax;
  const thick = Math.max(2, Math.round(half * 2 * Math.SQRT2));
  for (let i = -half; i <= n + half; i++) {
    const t = Math.min(1, Math.max(0, i / n));
    const top = Math.round(ay + (by - ay) * t) - Math.round(thick / 2);
    const bot = top + thick;
    const x = ax + i;
    const edge = i === -half || i === n + half;
    rect(ctx, x, top - L - 1, 1, bot - top + L + 2, OUT);
    if (edge) continue;
    rect(ctx, x, top - L, 1, thick, CAP);
    rect(ctx, x, top - L, 1, 1, CAP_HI);
    const fy = bot - L, fh = L;
    if (door) {
      const frame = i < 1 || i > n - 1;
      rect(ctx, x, fy, 1, fh, frame ? "#d6d1c7" : "#f4f1ea");
      if (!frame && i % 6 === 3) rect(ctx, x, fy + 3, 1, fh - 6, "#e2ddd3");
      if (i === Math.round(n * 0.75)) rect(ctx, x, fy + Math.floor(fh / 2), 2, 2, "#c9a74a");
    } else {
      rect(ctx, x, fy, 1, fh, i % 4 === 2 ? FACE_STRIPE : FACE);
      rect(ctx, x, fy, 1, 1, FACE_SHADE);
      rect(ctx, x, bot - 7, 1, 1, "#f6f4f0");
      rect(ctx, x, bot - 6, 1, 1, FACE_SHADE);
      rect(ctx, x, bot - 3, 1, 3, BASE);
    }
  }
}
