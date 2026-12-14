// Furniture sprites. Each takes the solid it represents and draws it in the
// oblique view: footprint on the floor, top face raised by its height.
import type { Solid } from "../houseMap";
import { OUT, box, carpetSteps, cylinder, px, disc, odisc, rect, rng, shadow, type Ctx } from "./draw";
import { bounds, hangingClothes } from "./walls";
import { bow, bulb, stocking } from "./decor";

// palette
const BROWN = ["#a8754a", "#8f5f39", "#754b2c", "#5a3820"]; // living-room couch (warm brown leather) light -> dark
const CREAM = ["#f3ead8", "#e2d4b6", "#c9b893", "#a8966f"];
const WALNUT = ["#6b4430", "#583624", "#47291b", "#36200f"];
const DARKWOOD = ["#6e4a32", "#5b3a26", "#4a2e1d", "#3a2316"];
const OAK = ["#d9a066", "#c98f55", "#b07842", "#8e5e31"];
const STEEL = ["#eef1f3", "#cfd4d8", "#aab1b7", "#868d94"];
const WHITE = ["#ffffff", "#f1f1ee", "#dcdcd7", "#bdbdb6"];
// Kitchen cabinets: light brown wood with brass pulls
const KITCHEN = ["#e0b47c", "#cf9f66", "#b88850", "#94683a"];
const BRASS = "#d4a93c";

const flick = (t: number, i: number) => Math.sin(t / 70 + i * 1.9) + Math.sin(t / 43 + i * 3.1);

// ------------------------------------------------------------- living room

export function fireplace(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H } = bounds(s);
  const L = 10;
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, "#d8bb8c", "#b9976a");
  const tx = X + 1, ty = Y - L + 1, tw = W - 2, th = H - 1;
  // TV mounted on the wall, above/behind the mantel
  rect(ctx, tx, ty + 6, 6, th - 12, OUT);
  rect(ctx, tx + 1, ty + 7, 4, th - 14, "#1c2230");
  rect(ctx, tx + 2, ty + 9, 1, th - 26, "#2e3a52");
  rect(ctx, tx + 3, ty + 9, 1, 4, "#45577a");
  // mantel shelf
  rect(ctx, tx + 7, ty + 1, 2, th - 2, "#c9a877");
  rect(ctx, tx + 7, ty + 1, 1, th - 2, "#ead3a8");
  // tan surround with dark copper tile and the black insert
  const sx = tx + 10, sw = tw - 10;
  rect(ctx, sx, ty + 6, sw, th - 12, "#5a3424");
  for (let yy = ty + 7; yy < ty + th - 7; yy += 3) {
    for (let xx = sx + ((yy - ty) % 6 === 1 ? 0 : 1); xx < sx + sw - 1; xx += 3) rect(ctx, xx, yy, 2, 2, "#7a4a32");
  }
  const fx = sx + 2, fy = ty + 14, fw = sw - 4, fh = th - 28;
  rect(ctx, fx - 1, fy - 1, fw + 2, fh + 2, OUT);
  rect(ctx, fx, fy, fw, fh, "#120c0a");
  // logs + animated flames
  rect(ctx, fx + 1, fy + 3, 2, fh - 6, "#5a3a22");
  rect(ctx, fx + 3, fy + 5, 2, fh - 10, "#6e4630");
  for (let i = 0; i < fh - 4; i++) {
    const n = flick(t, i);
    const len = Math.max(1, Math.round(2 + n));
    rect(ctx, fx + fw - 1 - len - 1, fy + 2 + i, len + 1, 1, "#e8571e");
    if (len > 1) rect(ctx, fx + fw - len - 1, fy + 2 + i, len - 1, 1, "#ffb22e");
    if (len > 2 && i % 2) rect(ctx, fx + fw - len, fy + 2 + i, 1, 1, "#fff2a6");
  }
  for (let i = 0; i < 3; i++) {
    const ey = fy + 2 + ((Math.floor(t / 120) * (i + 3) + i * 7) % (fh - 4));
    rect(ctx, fx + fw - 1, ey, 1, 1, "#ffcf5a"); // embers
  }
  // garland along the mantel with lights, stockings hanging off it
  for (let yy = ty + 1; yy < ty + th - 1; yy++) {
    rect(ctx, tx + 7 + ((yy >> 1) & 1), yy, 2, 1, yy % 3 ? "#2f6b3a" : "#3f8a4a");
    if (yy % 5 === 0) bulb(ctx, tx + 8, yy, yy, t);
  }
  bow(ctx, tx + 8, ty + 2);
  bow(ctx, tx + 8, ty + th - 4);
  stocking(ctx, X + W, ty + 10, "#c0392b");
  stocking(ctx, X + W, ty + 21, "#27ae60");
  stocking(ctx, X + W, ty + 32, "#c0392b");
}

export function sideboard(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, OAK[1], OAK[2]);
  const ty = Y - L + 1;
  for (let i = 0; i < 6; i++) rect(ctx, X + 2 + (i % 3) * 3, ty + 2 + i * 4, 3, 1, OAK[2]);
  // carved door fronts seen along its edge
  rect(ctx, X + W - 4, ty + 1, 3, H - 3, OAK[3]);
  for (let yy = ty + 3; yy < ty + H - 3; yy += 7) rect(ctx, X + W - 3, yy, 1, 4, "#e0b84c");
  // front: ornate panels
  rect(ctx, X + 2, Y + H - L + 1, W - 4, L - 3, OAK[3]);
  rect(ctx, X + 3, Y + H - L + 2, W - 6, L - 5, OAK[0]);
  rect(ctx, X + Math.floor(W / 2), Y + H - L + 3, 1, 2, "#e0b84c");
  // lamp + mini poinsettia on top
  rect(ctx, X + 4, ty + 3, 5, 1, "#e0b84c");
  rect(ctx, X + 6, ty - 3, 1, 6, "#6b5a3a");
  rect(ctx, X + 3, ty - 8, 7, 5, OUT);
  rect(ctx, X + 4, ty - 7, 5, 3, "#fff0c4");
  odisc(ctx, X + 6, ty + 15, 2, 2, "#c0392b");
  rect(ctx, X + 6, ty + 15, 1, 1, "#ffd23f");
  rect(ctx, X + 4, ty + 17, 1, 1, "#2f6b3a");
}

const GREY_COUCH = ["#a39d95", "#8c867f", "#746e68", "#5c5752"];

export function couchBack(ctx: Ctx, s: Solid, GREY = BROWN) {
  const { X, Y, W, H } = bounds(s);
  shadow(ctx, X, Y, W, H);
  // backrest
  box(ctx, X, Y, W, 7, 14, GREY[1], GREY[2]);
  for (let xx = X + 6; xx < X + W - 2; xx += 8) {
    rect(ctx, xx, Y - 4, 1, 1, GREY[3]); // tufting
    rect(ctx, xx + 4, Y - 1, 1, 1, GREY[3]);
  }
  // seat
  box(ctx, X, Y + 7, W, H - 7, 6, GREY[0], GREY[2]);
  const seatTop = Y + 2, seatH = H - 8;
  for (const k of [1, 2]) rect(ctx, X + Math.round(((W - 24) * k) / 3), seatTop, 1, seatH, GREY[2]);
  rect(ctx, X + 1, seatTop, W - 2, 1, "#bd8a5c");
  for (let xx = X + 2; xx < X + W - 2; xx += 2) rect(ctx, xx, Y + H - 6, 1, 1, GREY[3]);
  // left arm
  box(ctx, X, Y + 1, 7, H - 1, 10, GREY[1], GREY[2]);
  rect(ctx, X + 1, Y - 8, 5, 1, "#bd8a5c");
  // throw pillows: plaid red and green
  pillow(ctx, X + 9, Y - 6, "#a8282b", "#d9b25c");
  pillow(ctx, X + 22, Y - 6, "#2f6b3a", "#c0392b");
  pillow(ctx, X + W - 34, Y - 6, "#e9dcc0", "#a8282b");
  // knit throw blanket over the corner
  rect(ctx, X + W - 16, Y - 2, 10, 9, OUT);
  rect(ctx, X + W - 15, Y - 1, 8, 7, "#c9b893");
  for (let i = 0; i < 4; i++) rect(ctx, X + W - 15, Y + i * 2, 8, 1, "#b39f78");
}

/** A couch seen from behind: the seat faces away from us (north) and the backrest runs along its south edge. */
export function couchFront(ctx: Ctx, s: Solid, GREY = BROWN) {
  const { X, Y, W, H } = bounds(s);
  shadow(ctx, X, Y, W, H);
  // seat, behind the backrest
  box(ctx, X, Y, W, H - 6, 6, GREY[0], GREY[2]);
  for (const k of [1, 2]) rect(ctx, X + Math.round(((W - 24) * k) / 3), Y - 5, 1, H - 12, GREY[2]);
  // throw pillows propped against the back
  pillow(ctx, X + 9, Y + H - 22, "#a8282b", "#d9b25c");
  pillow(ctx, X + W - 34, Y + H - 22, "#2f6b3a", "#c0392b");
  // backrest, the side nearest us
  box(ctx, X, Y + H - 7, W, 7, 14, GREY[1], GREY[2]);
  for (let xx = X + 6; xx < X + W - 2; xx += 8) rect(ctx, xx, Y + H - 10, 1, 1, GREY[3]);
}

function pillow(ctx: Ctx, x: number, y: number, c: string, stripe: string) {
  rect(ctx, x, y, 9, 8, OUT);
  rect(ctx, x + 1, y + 1, 7, 6, c);
  rect(ctx, x + 1, y + 3, 7, 1, stripe);
  rect(ctx, x + 4, y + 1, 1, 6, stripe);
  rect(ctx, x + 1, y + 1, 7, 1, "rgba(255,255,255,0.25)");
}

export function couchSide(ctx: Ctx, s: Solid, GREY = BROWN, backOnLeft = false) {
  const { X, Y, W, H } = bounds(s);
  shadow(ctx, X, Y, W, H);
  // backrest along the wall side, seat facing into the room
  const bx = backOnLeft ? X : X + W - 7, sx = backOnLeft ? X + 6 : X;
  box(ctx, bx, Y - 2, 7, H + 2, 14, GREY[1], GREY[2]);
  for (let yy = Y - 10; yy < Y + H - 16; yy += 8) rect(ctx, bx + 3, yy, 1, 1, GREY[3]);
  box(ctx, sx, Y - 1, W - 6, H - 6, 6, GREY[0], GREY[2]);
  for (const k of [1, 2]) rect(ctx, sx + 1, Y - 7 + Math.round(((H - 7) * k) / 3), W - 8, 1, GREY[2]);
  // arm at the near end
  box(ctx, X, Y + H - 7, W, 7, 10, GREY[1], GREY[2]);
  rect(ctx, X + 1, Y + H - 16, W - 2, 1, GREY[0]);
  pillow(ctx, backOnLeft ? X + 8 : X + W - 15, Y + 22, "#a8282b", "#d9b25c");
}

export function swivel(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  disc(ctx, cx + 2, Y + H - 2, 10, 3, "rgba(40,20,10,0.22)");
  rect(ctx, cx - 3, Y + H - 5, 7, 3, "#6e6a64");
  // barrel body; the opening faces away from us (toward the couch)
  cylinder(ctx, cx, Y + 6, 9, 6, 8, WHITE[1], WHITE[2]);
  rect(ctx, cx - 9, Y + 13, 19, 1, "#e9e7e1");
  disc(ctx, cx, Y + 3, 7, 4, OUT);
  disc(ctx, cx, Y + 3, 6, 3, WHITE[3]);
  disc(ctx, cx, Y + 4, 5, 2, WHITE[0]); // seat cushion
  rect(ctx, cx - 3, Y + 3, 3, 1, "#ffffff");
  rect(ctx, cx - 3, Y + 6, 7, 1, WHITE[2]); // inside of the curved back
  // sherpa texture on the rim
  for (let i = -7; i <= 7; i += 3) rect(ctx, cx + i, Y + 9 + (i & 1), 1, 1, WHITE[2]);
}

export function plant(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  disc(ctx, cx + 2, Y + H - 2, 7, 2, "rgba(40,20,10,0.25)");
  cylinder(ctx, cx, Y + H - 9, 4, 2, 6, "#3a2a1e", "#222226");
  rect(ctx, cx - 3, Y + H - 6, 7, 1, "#3a3a40");
  // thin trunk
  rect(ctx, cx, Y - 10, 1, H, "#5a3a22");
  rect(ctx, cx - 1, Y - 4, 1, 6, "#5a3a22");
  // leafy canopy
  const r = rng(7);
  const greens = ["#2a6b35", "#3a8a45", "#4fa356", "#22552c"];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const lx = cx + Math.round(Math.cos(a) * d * 8), ly = Y - 14 + Math.round(Math.sin(a) * d * 11);
    rect(ctx, lx - 1, ly, 3, 2, OUT);
  }
  const r2 = rng(7);
  for (let i = 0; i < 70; i++) {
    const a = r2() * Math.PI * 2, d = Math.sqrt(r2());
    const lx = cx + Math.round(Math.cos(a) * d * 8), ly = Y - 14 + Math.round(Math.sin(a) * d * 11);
    rect(ctx, lx, ly, 2, 1, greens[i % 4]);
    if (lx < cx && i % 3 === 0) rect(ctx, lx, ly, 1, 1, "#6cc36f");
  }
}

// ----------------------------------------------------------------- dining

export function table(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X + 2, Y + H - 2, W, 3, "rgba(40,20,10,0.25)");
  // legs + apron
  for (const lx of [X + 1, X + W - 4, X + Math.floor(W / 2) - 1]) {
    rect(ctx, lx - 1, Y + H - L, 5, L, OUT);
    rect(ctx, lx, Y + H - L, 3, L - 1, WALNUT[2]);
  }
  rect(ctx, X, Y - L, W, H + 3, OUT);
  rect(ctx, X + 1, Y + H - L, W - 2, 2, WALNUT[2]);
  // top with grain, split into three leaves
  const ty = Y - L + 1, th = H - 1;
  rect(ctx, X + 1, ty, W - 2, th, WALNUT[1]);
  rect(ctx, X + 1, ty, W - 2, 1, WALNUT[0]);
  const r = rng(11);
  for (let i = 0; i < 40; i++) rect(ctx, X + 2 + Math.floor(r() * (W - 10)), ty + 1 + Math.floor(r() * (th - 2)), 4 + Math.floor(r() * 8), 1, r() < 0.5 ? WALNUT[0] : WALNUT[2]);
  for (const k of [1, 2]) rect(ctx, X + Math.round((W * k) / 3), ty, 1, th, WALNUT[3]);
  // plaid runner down the middle
  const ry = ty + Math.floor(th / 2) - 4;
  rect(ctx, X + 6, ry, W - 12, 8, "#9b2226");
  rect(ctx, X + 6, ry, W - 12, 1, "#d9b25c");
  rect(ctx, X + 6, ry + 7, W - 12, 1, "#d9b25c");
  for (let xx = X + 9; xx < X + W - 8; xx += 6) rect(ctx, xx, ry + 1, 1, 6, "#7f1b1f");
  // place settings
  for (const px_ of [X + 8, X + 28, X + 48, X + 68]) {
    plate(ctx, px_, ty + 5);
    plate(ctx, px_, ty + th - 6);
  }
  plate(ctx, X + 4, ry + 4);
  plate(ctx, X + W - 5, ry + 4);
  // greenery centerpiece with candles
  const cx = X + Math.floor(W / 2);
  for (let i = -16; i <= 16; i++) rect(ctx, cx + i, ry + 3 + (i & 1), 1, 2, i % 3 ? "#2f6b3a" : "#3f8a4a");
  for (const k of [-10, 0, 10]) rect(ctx, cx + k, ry + 3, 1, 1, "#e74c3c");
  for (const [i, k] of [-12, 12].entries()) {
    rect(ctx, cx + k - 1, ry - 4, 3, 7, OUT);
    rect(ctx, cx + k, ry - 3, 1, 5, "#f7f2e2");
    const f = flick(t, i) > 0;
    rect(ctx, cx + k, ry - 6, 1, 2, f ? "#ffcf5a" : "#ff9a2e");
    if (f) rect(ctx, cx + k, ry - 7, 1, 1, "#fff2a6");
  }
}

function plate(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx, cy, 3, 2, "#c9c4b8");
  disc(ctx, cx, cy, 2, 1, "#ffffff");
}

/** Upholstered dining chair; `facing` is the direction the sitter looks. */
export function chair(ctx: Ctx, s: Solid, facing: "N" | "S" | "E" | "W") {
  const { X, Y, W, H } = bounds(s);
  rect(ctx, X + 1, Y + H - 1, W, 2, "rgba(40,20,10,0.22)");
  const seat = (x: number, y: number, w: number, h: number) => {
    rect(ctx, x, y - 7, w, h + 7, OUT);
    rect(ctx, x + 1, y - 6, w - 2, h - 1, CREAM[0]);
    rect(ctx, x + 1, y - 6, w - 2, 1, "#ffffff");
    rect(ctx, x + 1, y + h - 7, w - 2, 2, CREAM[2]);
      // legs (floor visible between them)
    rect(ctx, x + 1, y + h - 5, w - 2, 4, "#3a2a22");
    rect(ctx, x + 2, y + h - 5, w - 4, 4, "#8f7a5a");
    rect(ctx, x + 1, y + h - 5, 1, 5, WALNUT[3]);
    rect(ctx, x + w - 2, y + h - 5, 1, 5, WALNUT[3]);
  };
  const back = (x: number, y: number, w: number, h: number, showFront: boolean) => {
    const lift = 16;
    rect(ctx, x + 1, y - lift, w - 2, 1, OUT);
    rect(ctx, x, y - lift + 1, w, h + lift - 1, OUT);
    rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, CREAM[1]);
    rect(ctx, x + 1, y + h - lift, w - 2, lift - 4, showFront ? CREAM[0] : CREAM[1]);
    rect(ctx, x + 1, y + h - lift, w - 2, 1, CREAM[2]);
    if (showFront) {
      for (let yy = y + h - lift + 3; yy < y + h - 5; yy += 3) rect(ctx, x + Math.floor(w / 2), yy, 1, 1, CREAM[2]);
    } else {
      rect(ctx, x + 2, y + h - lift + 2, w - 4, lift - 8, CREAM[2]); // piping on the back
      rect(ctx, x + 3, y + h - lift + 3, w - 6, lift - 10, CREAM[1]);
    }
    rect(ctx, x + 1, y + h - 4, 1, 4, WALNUT[3]);
    rect(ctx, x + w - 2, y + h - 4, 1, 4, WALNUT[3]);
  };
  if (facing === "S") {
    back(X + 1, Y, W - 2, 3, true);
    seat(X, Y + 3, W, H - 3);
  } else if (facing === "N") {
    seat(X, Y, W, H - 3);
    back(X + 1, Y + H - 3, W - 2, 3, false);
  } else if (facing === "E") {
    seat(X, Y, W, H);
    back(X, Y, 3, H, true);
  } else {
    seat(X, Y, W, H);
    back(X + W - 3, Y, 3, H, true);
  }
}

// ---------------------------------------------------------------- kitchen

function cabinetFront(
  ctx: Ctx, x: number, y: number, w: number, h: number, wood: string[], doorW: number, pull = STEEL[1],
) {
  rect(ctx, x, y, w, h, wood[2]);
  for (let dx = 0; dx + 2 < w; dx += doorW) {
    const dw = Math.min(doorW - 1, w - dx);
    rect(ctx, x + dx, y, dw, h - 1, wood[1]);
    rect(ctx, x + dx, y, 1, h - 1, wood[0]);
    rect(ctx, x + dx + dw - 2, y + 1, 1, 2, pull);
  }
  rect(ctx, x, y + h - 1, w, 1, wood[3]);
}

/**
 * Sparkly white quartz: a cool pale-grey base (so it reads apart from the white
 * walls), soft grey veining, bright glints, and a darker polished edge.
 */
export function quartzTop(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  rect(ctx, x, y, w, h, "#e1e4e8");
  const r = rng(seed);
  // a few long diagonal grey veins
  for (let v = 0; v < Math.max(2, Math.floor((w * h) / 220)); v++) {
    let vx = x + Math.floor(r() * w), vy = y + Math.floor(r() * h);
    for (let k = 0; k < 14; k++) {
      if (vx >= x && vx < x + w && vy >= y && vy < y + h) rect(ctx, vx, vy, 1, 1, k % 4 === 0 ? "#a9adb4" : "#c2c6cc");
      vx += 1;
      vy += r() < 0.45 ? 1 : 0;
    }
  }
  for (let i = 0; i < (w * h) / 7; i++) {
    const v = r();
    rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, v < 0.5 ? "#d3d7dc" : v < 0.85 ? "#f2f4f6" : "#ffffff");
  }
  // sparkles + polished edges
  for (let i = 0; i < (w * h) / 45; i++) rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, "#ffffff");
  rect(ctx, x, y, w, 1, "#f6f8fa");
  rect(ctx, x, y + h - 1, w, 1, "#a9adb4");
}

function counterTop(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  quartzTop(ctx, x, y, w, h, seed);
}

export function sinkCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  counterTop(ctx, X + 1, Y - L + 1, W - 2, H - 1, 5);
  rect(ctx, X + 1, Y + H - L, W - 2, 1, "#1d1d21");
  cabinetFront(ctx, X + 1, Y + H - L + 1, W - 2, L - 2, KITCHEN, 9, BRASS);
  // double stainless sink with faucet
  const sx = X + 27, sy = Y - L + 3;
  rect(ctx, sx - 1, sy - 1, 22, 11, OUT);
  rect(ctx, sx, sy, 20, 9, STEEL[1]);
  rect(ctx, sx + 1, sy + 1, 8, 7, STEEL[3]);
  rect(ctx, sx + 11, sy + 1, 8, 7, STEEL[3]);
  rect(ctx, sx + 1, sy + 1, 8, 1, STEEL[2]);
  rect(ctx, sx + 11, sy + 1, 8, 1, STEEL[2]);
  rect(ctx, sx + 9, sy - 5, 2, 6, STEEL[2]); // faucet neck
  rect(ctx, sx + 9, sy - 5, 4, 1, STEEL[0]);
  rect(ctx, sx + 12, sy - 4, 1, 2, STEEL[2]);
  // dish soap, cutting board, poinsettia
  rect(ctx, sx + 23, sy - 1, 2, 4, "#5fb36b");
  rect(ctx, X + 6, sy, 12, 7, OUT);
  rect(ctx, X + 7, sy + 1, 10, 5, OAK[0]);
  rect(ctx, X + 7, sy + 1, 10, 1, "#ecc08a");
  odisc(ctx, X + W - 9, sy + 3, 3, 2, "#c0392b");
  rect(ctx, X + W - 9, sy + 3, 1, 1, "#ffd23f");
  rect(ctx, X + W - 11, sy + 7, 5, 2, "#c9a74a");
}

/** Base cabinets along the east wall with floating warm-wood uppers above. */
export function longCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const L = 8; // base cabinets are ~1 ft tall in the view
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, WHITE[1], KITCHEN[1]);
  const ty = Y - L + 1;
  quartzTop(ctx, X + 1, ty, W - 2, H - 1, 31);
  cabinetFront(ctx, X + 1, Y + H - L, W - 2, L - 1, KITCHEN, 8, BRASS);
  // door fronts peeking along the counter's west edge
  for (let yy = ty + 6; yy < ty + H - 4; yy += 12) rect(ctx, X + 1, yy, 1, 8, KITCHEN[2]);
  // countertop things: coffee maker, fruit bowl
  rect(ctx, X + 3, ty + 10, 6, 8, OUT);
  rect(ctx, X + 4, ty + 11, 4, 6, "#2b2b30");
  rect(ctx, X + 4, ty + 14, 2, 2, "#6a3b1e");
  odisc(ctx, X + 6, ty + 48, 3, 2, "#e8e2d4");
  for (const [dx, dy] of [[-1, -1], [1, 0], [0, 1]]) rect(ctx, X + 6 + dx, ty + 48 + dy, 2, 1, "#f39c12");
  // upper cabinets hung on the wall: shallow, floating from ~1.6 ft to the top
  const uw = 6, ux = X + W - uw, uTop = px(s.height), uBot = 13;
  rect(ctx, ux, Y + H - uBot, uw, 2, "rgba(40,20,10,0.25)"); // under-cabinet shadow
  rect(ctx, ux - 1, Y - uTop, uw + 1, H + uTop - uBot, OUT);
  rect(ctx, ux, Y - uTop + 1, uw - 1, H - 1, KITCHEN[2]);
  for (let yy = Y - uTop + 1; yy < Y + H - uTop; yy += 11) {
    rect(ctx, ux, yy, uw - 1, 1, KITCHEN[3]);
    rect(ctx, ux, yy + 1, 1, 9, KITCHEN[0]);
    rect(ctx, ux + 1, yy + 8, 1, 2, BRASS); // pull
  }
  cabinetFront(ctx, ux, Y + H - uTop, uw - 1, uTop - uBot - 1, KITCHEN, 6, BRASS);
}

export function island(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 1, OUT);
  quartzTop(ctx, X, Y - L, W, H - 1, 3);
  rect(ctx, X, Y + H - L - 1, W, 1, "#d6d6d1");
  cabinetFront(ctx, X, Y + H - L, W, L, KITCHEN, 10, BRASS);
  // bowl of clementines + poinsettia
  odisc(ctx, X + 9, Y - L + 12, 4, 3, "#ffffff");
  for (const [dx, dy] of [[-2, -1], [1, -1], [-1, 1], [2, 0]]) rect(ctx, X + 9 + dx, Y - L + 12 + dy, 2, 2, "#f39c12");
  odisc(ctx, X + 19, Y - L + 26, 4, 3, "#c0392b");
  rect(ctx, X + 18, Y - L + 25, 2, 2, "#ffd23f");
  rect(ctx, X + 15, Y - L + 28, 2, 1, "#2f6b3a");
  rect(ctx, X + 22, Y - L + 27, 2, 1, "#2f6b3a");
}

/**
 * Fridge and oven tower face north into the kitchen, so from this camera we see
 * their tops; the fronts show only as the door tops along the north edge.
 */
function northTop(ctx: Ctx, s: Solid, top: string, edge: string) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, top);
  rect(ctx, X + 1, Y - L + 1, W - 2, 2, edge); // front (north) edge catching light
  rect(ctx, X + 1, Y + H - L, W - 2, L - 1, "#bdb8ae"); // back, mostly hidden by the wall
  return { X, ty: Y - L + 1, W, H };
}

export function fridge(ctx: Ctx, s: Solid) {
  const { X, ty, W, H } = northTop(ctx, s, STEEL[2], STEEL[0]);
  const mid = X + Math.floor(W / 2);
  rect(ctx, mid, ty, 1, 3, STEEL[3]); // French-door seam
  rect(ctx, mid - 3, ty - 2, 1, 3, STEEL[1]); // handles
  rect(ctx, mid + 2, ty - 2, 1, 3, STEEL[1]);
  rect(ctx, X + 1, ty + H - 4, W - 2, 1, STEEL[3]);
  for (let xx = X + 3; xx < X + W - 3; xx += 3) rect(ctx, xx, ty + 5, 1, H - 10, STEEL[3]); // vent grille
  // a basket of gift-wrap rolls stored on top
  rect(ctx, X + W - 8, ty + 6, 5, 4, "#c0392b");
  rect(ctx, X + W - 8, ty + 8, 5, 1, "#ffd23f");
}

export function ovenTower(ctx: Ctx, s: Solid) {
  const { X, ty, W, H } = northTop(ctx, s, KITCHEN[2], KITCHEN[0]);
  for (let yy = ty + 4; yy < ty + H - 2; yy += 3) rect(ctx, X + 1, yy, W - 2, 1, KITCHEN[3]); // grain
  // stainless oven/microwave trim showing at the front edge
  rect(ctx, X + 4, ty, W - 8, 2, STEEL[1]);
  rect(ctx, X + 5, ty + 1, 3, 1, "#59d1ff");
}

/**
 * Stairs seen from above, both opening west onto the hall. The north flight
 * drops east into the dark basement; the south flight climbs east (treads get
 * lighter as they rise) up to the second floor. A rail with garland divides them.
 */
export function stairs(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H } = bounds(s);
  const steps = 8;
  const half = Math.floor(H / 2);
  rect(ctx, X, Y, W, H, OUT);

  // carpeted flights: north one drops toward the basement, south one climbs upstairs
  carpetSteps(ctx, X + 1, Y + 1, W - 2, half - 2, steps, false);
  carpetSteps(ctx, X + 1, Y + half + 1, W - 2, H - half - 2, steps, true);

  // rail between the flights, wrapped in garland with lights
  const ry = Y + half - 1;
  rect(ctx, X, ry - 1, W, 3, OUT);
  rect(ctx, X + 1, ry, W - 2, 1, WALNUT[0]);
  for (let k = 1; k < W - 1; k += 2) rect(ctx, X + k, ry + (k % 4 === 1 ? -1 : 1), 2, 1, "#2f6b3a");
  for (let i = 0, x = X + 3; x < X + W - 2; x += 7, i++) bulb(ctx, x, ry, i, t);
  rect(ctx, X - 1, ry - 4, 4, 7, OUT); // newel post at the hall end
  rect(ctx, X, ry - 3, 2, 5, WALNUT[1]);
  bow(ctx, X + 1, ry - 5);
}

export const couchBackGrey = (ctx: Ctx, s: Solid) => couchBack(ctx, s, GREY_COUCH);
export const couchFrontGrey = (ctx: Ctx, s: Solid) => couchFront(ctx, s, GREY_COUCH);
export const couchSideGrey = (ctx: Ctx, s: Solid) => couchSide(ctx, s, GREY_COUCH);
export const couchSideGreyLeft = (ctx: Ctx, s: Solid) => couchSide(ctx, s, GREY_COUCH, true);

// ---------------------------------------------------------------- garage

/** White Kia Sorento seen from above, nose to the north (parked facing the house). */
export function car(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  const f = (k: number) => Math.round(H * k); // positions as fractions of the car's length
  rect(ctx, X + 2, Y + H - L - 1, W, 3, "rgba(30,30,40,0.3)"); // shadow on the concrete
  // wheels poking out at the corners
  for (const [wx, wy] of [[X - 2, Y + f(0.12)], [X + W - 1, Y + f(0.12)], [X - 2, Y + f(0.8)], [X + W - 1, Y + f(0.8)]]) {
    rect(ctx, wx, wy - L, 3, f(0.08), "#1b1b1f");
  }
  const ty = Y - L;
  // body with rounded corners
  rect(ctx, X, ty + 2, W, H - 4, OUT);
  rect(ctx, X + 2, ty, W - 4, H, OUT);
  rect(ctx, X + 1, ty + 2, W - 2, H - 4, "#f4f4f2");
  rect(ctx, X + 3, ty + 1, W - 6, H - 2, "#f4f4f2");
  rect(ctx, X + W - 3, ty + 4, 2, H - 8, "#d9d9d6"); // shading down the right side
  rect(ctx, X + 1, ty + H - 3, W - 2, 2, "#d9d9d6"); // rear bumper
  // hood (north) with a center crease, headlights and grille
  rect(ctx, X + Math.floor(W / 2), ty + 3, 1, f(0.17), "#e2e2df");
  rect(ctx, X + 2, ty + 1, 6, 2, "#fff6c8");
  rect(ctx, X + W - 8, ty + 1, 6, 2, "#fff6c8");
  rect(ctx, X + 10, ty, W - 20, 2, "#2a2a2e");
  rect(ctx, X + Math.floor(W / 2) - 3, ty, 6, 1, "#c0c4c8"); // badge
  // windshield, roof with rails, rear window, side windows
  rect(ctx, X + 4, ty + f(0.21), W - 8, f(0.11), "#2c3a4a");
  rect(ctx, X + 6, ty + f(0.22), 6, 2, "#5d7690"); // glare
  rect(ctx, X + 4, ty + f(0.32), W - 8, f(0.42), "#eaeae7"); // roof
  rect(ctx, X + 6, ty + f(0.34), 1, f(0.38), "#9a9ea3"); // roof rails
  rect(ctx, X + W - 7, ty + f(0.34), 1, f(0.38), "#9a9ea3");
  rect(ctx, X + 3, ty + f(0.21), 1, f(0.56), "#2c3a4a");
  rect(ctx, X + W - 4, ty + f(0.21), 1, f(0.56), "#2c3a4a");
  rect(ctx, X + 5, ty + f(0.74), W - 10, f(0.06), "#2c3a4a"); // rear window
  rect(ctx, X + 3, ty + H - 5, 4, 2, "#c0392b"); // tail lights
  rect(ctx, X + W - 7, ty + H - 5, 4, 2, "#c0392b");
  rect(ctx, X - 2, ty + f(0.22), 2, 3, "#f4f4f2"); // side mirrors
  rect(ctx, X + W, ty + f(0.22), 2, 3, "#f4f4f2");
}

// ------------------------------------------------------------- bedrooms

/** Front-loading washer/dryer seen from above, facing east: controls and round door on that side. */
export function washer(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, WHITE[1], WHITE[2]);
  const ty = Y - L;
  rect(ctx, X + W - 4, ty + 1, 3, H - 2, "#c9ced3"); // control strip along the front (east) edge
  rect(ctx, X + W - 3, ty + 3, 1, 2, "#59d1ff");
  rect(ctx, X + W - 3, ty + H - 5, 1, 2, "#2a2a2a");
  // round porthole door bulging out of the east face
  const cy = Y + Math.floor(H / 2) - Math.floor(L / 2);
  rect(ctx, X + W - 1, cy - 4, 3, 8, OUT);
  rect(ctx, X + W, cy - 3, 1, 6, "#9fb3c2");
  rect(ctx, X + W, cy - 2, 1, 1, "#ffffff");
}

/** Built-in alcove tub: white rim, rounded basin with water, faucet at one end. */
export function tubAlcove(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, WHITE[1], WHITE[2]);
  const ty = Y - L;
  // basin inset with rounded corners
  const bx = X + 3, by = ty + 3, bw = W - 6, bh = H - 6;
  rect(ctx, bx + 1, by, bw - 2, bh, "#c9d3d8");
  rect(ctx, bx, by + 1, bw, bh - 2, "#c9d3d8");
  rect(ctx, bx + 2, by + 1, bw - 4, bh - 2, "#a9d4e8"); // water
  rect(ctx, bx + 3, by + 2, bw - 10, 1, "#d6eef8"); // ripple
  rect(ctx, bx + 8, by + bh - 3, bw - 16, 1, "#d6eef8");
  // faucet + knobs at the west end
  rect(ctx, X + 1, ty + Math.floor(H / 2) - 1, 3, 2, STEEL[2]);
  rect(ctx, X + 1, ty + Math.floor(H / 2) - 4, 2, 2, STEEL[1]);
  rect(ctx, X + 1, ty + Math.floor(H / 2) + 2, 2, 2, STEEL[1]);
  // rubber duck, obviously
  rect(ctx, bx + bw - 8, by + 3, 3, 3, "#ffd23f");
  rect(ctx, bx + bw - 6, by + 2, 2, 2, "#ffd23f");
  rect(ctx, bx + bw - 4, by + 3, 1, 1, "#f39c12");
}

/** Freestanding oval soaking tub. */
export function tubOval(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  const cx = X + Math.floor(W / 2), cy = Y - L + Math.floor(H / 2);
  const rx = Math.floor(W / 2) - 1, ry = Math.floor(H / 2) - 1;
  disc(ctx, cx + 1, Y + H - 1, rx, 2, "rgba(40,20,10,0.2)"); // floor shadow
  // sides: a slightly darker oval stacked below the rim
  for (let k = L; k > 0; k--) disc(ctx, cx, cy + k, rx, ry, k === L ? OUT : WHITE[2]);
  odisc(ctx, cx, cy, rx, ry, WHITE[0]); // rim
  disc(ctx, cx, cy, rx - 3, ry - 2, "#c9d3d8"); // basin edge
  disc(ctx, cx, cy, rx - 4, ry - 3, "#a9d4e8"); // water
  rect(ctx, cx - 6, cy - 2, 8, 1, "#d6eef8");
  rect(ctx, cx + 2, cy + 2, 6, 1, "#d6eef8");
  // floor-mounted filler at the end
  rect(ctx, X + W - 2, cy - L - 6, 2, 8, STEEL[2]);
  rect(ctx, X + W - 5, cy - L - 6, 4, 1, STEEL[1]);
}

/** Walk-in glass shower: tiled floor with a drain, glass panels on the open sides. */
export function shower(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  const ty = Y - L;
  rect(ctx, X - 1, ty - 1, W + 2, H + L + 2, OUT);
  // floor tiles
  for (let yy = 0; yy < H; yy += 4) for (let xx = 0; xx < W; xx += 4) {
    rect(ctx, X + xx, Y + yy - Math.floor(L / 3), 4, 4, "#9fb0ba");
    rect(ctx, X + xx + 1, Y + yy - Math.floor(L / 3) + 1, 3, 3, "#dfe7ec");
  }
  odisc(ctx, X + Math.floor(W / 2), Y + Math.floor(H / 2) - Math.floor(L / 3), 1, 1, STEEL[3]); // drain
  // glass: translucent panels on the front and the east side, with a steel frame
  ctx.fillStyle = "rgba(190,225,240,0.35)";
  ctx.fillRect(X, ty, W, H + L);
  rect(ctx, X, ty, W, 1, STEEL[2]);
  rect(ctx, X + W - 1, ty, 1, H + L, STEEL[2]);
  rect(ctx, X, Y + H - 1, W, 1, STEEL[2]);
  rect(ctx, X + 3, ty + 3, 1, H + L - 8, "rgba(255,255,255,0.7)"); // glare
  rect(ctx, X + 5, ty + 3, 1, 4, "rgba(255,255,255,0.7)");
  // rain head on the back wall
  rect(ctx, X + Math.floor(W / 2) - 2, ty + 2, 4, 2, STEEL[1]);
}

/** Open clothes rack (walk-in closets): a rod of hanging clothes on a low frame. */
export function clothesRack(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y + H - L, W, L, "#8a6a4a");
  hangingClothes(ctx, X, Y - L, W, H, W >= H ? "x" : "y", s.x * 5 + s.y);
}

/** Tall standing mirror on a frame. */
export function mirror(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y - L, W, H + L, "#7a5a3c");
  rect(ctx, X + 2, Y - L + 2, W - 4, H + L - 4, "#c9dde8");
  rect(ctx, X + 3, Y - L + 3, 2, H + L - 8, "#eef6fa"); // glare
  rect(ctx, X + W - 6, Y - L + 6, 1, 4, "#eef6fa");
}

/**
 * Bed seen from above with its headboard against the west or east wall:
 * pillows at the head, a folded-back sheet, then a blanket in `s.color`.
 */
export function bed(ctx: Ctx, s: Solid, head: "W" | "E") {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  const ty = Y - L;
  rect(ctx, X - 1, ty - 1, W + 2, H + L + 2, OUT);
  rect(ctx, X, Y + H - L, W, L, WALNUT[2]); // frame front
  rect(ctx, X, ty, W, H, WHITE[1]); // mattress top
  // blanket covers the foot two-thirds, with a folded sheet edge
  const hb = 4, pillowW = Math.max(6, Math.round(W * 0.2));
  const bx = head === "W" ? X + hb + pillowW + 3 : X;
  const bw = W - hb - pillowW - 3;
  rect(ctx, bx, ty, bw, H, s.color);
  rect(ctx, bx, ty + H - 2, bw, 2, shadeOf(s.color));
  rect(ctx, head === "W" ? bx : bx + bw - 2, ty, 2, H, WHITE[0]); // sheet fold
  for (let yy = ty + 3; yy < ty + H - 3; yy += 4) rect(ctx, bx + 3, yy, bw - 6, 1, "rgba(255,255,255,0.12)");
  // pillows
  const px0 = head === "W" ? X + hb + 1 : X + W - hb - pillowW - 1;
  const ph = Math.floor((H - 4) / 2);
  for (const py of [ty + 2, ty + 2 + ph + 1]) {
    rect(ctx, px0 - 1, py - 1, pillowW + 2, ph + 1, OUT);
    rect(ctx, px0, py, pillowW, ph - 1, WHITE[0]);
    rect(ctx, px0, py + ph - 2, pillowW, 1, WHITE[2]);
  }
  // tall headboard
  const hx = head === "W" ? X : X + W - hb;
  rect(ctx, hx - 1, ty - 8, hb + 2, H + 9, OUT);
  rect(ctx, hx, ty - 7, hb, H + 7, WALNUT[1]);
  rect(ctx, hx, ty - 7, hb, 1, WALNUT[0]);
}

function shadeOf(c: string) {
  const n = parseInt(c.slice(1), 16);
  const d = (v: number) => Math.max(0, Math.round(v * 0.75));
  return `rgb(${d(n >> 16)},${d((n >> 8) & 255)},${d(n & 255)})`;
}

// ------------------------------------------------------- office and bath

export function bookshelf(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, OAK[1], OAK[2]);
  const fy = Y + H - L;
  const r = rng(21);
  const books = ["#a8282b", "#2e5e8c", "#2f6b3a", "#d9b25c", "#6b3d7a", "#e8e2d4", "#c0632a", "#1f3a52"];
  const shelfH = 6;
  for (let sh = 0; sh < 2; sh++) {
    const sy = fy + 1 + sh * (shelfH + 1);
    rect(ctx, X + 2, sy, W - 4, shelfH, OAK[3]);
    let bx = X + 2;
    while (bx < X + W - 3) {
      const bw = 1 + Math.floor(r() * 2), bh = 3 + Math.floor(r() * 3);
      if (r() < 0.08) { bx += 3; continue; }
      rect(ctx, bx, sy + shelfH - bh, bw, bh, books[Math.floor(r() * books.length)]);
      bx += bw;
    }
    rect(ctx, X + 1, sy + shelfH, W - 2, 1, OAK[0]);
  }
  // lower cabinet doors
  const dy = fy + 2 * (shelfH + 1) + 1;
  const dh = L - (dy - fy) - 1;
  rect(ctx, X + 2, dy, Math.floor(W / 2) - 3, dh, OAK[0]);
  rect(ctx, X + Math.floor(W / 2) + 1, dy, Math.floor(W / 2) - 3, dh, OAK[0]);
  rect(ctx, X + Math.floor(W / 2) - 2, dy + 1, 1, 2, "#e0b84c");
  rect(ctx, X + Math.floor(W / 2) + 2, dy + 1, 1, 2, "#e0b84c");
  // framed photo + small mug tree on top
  rect(ctx, X + 5, Y - L - 2, 6, 6, OUT);
  rect(ctx, X + 6, Y - L - 1, 4, 4, "#8fb3c8");
  rect(ctx, X + W - 10, Y - L + 2, 5, 4, "#2f6b3a");
  rect(ctx, X + W - 9, Y - L + 1, 3, 1, "#c0392b");
}

export function desk(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X + 2, Y + H - 1, W, 2, "rgba(40,20,10,0.22)");
  // slim tapered legs with brass feet
  for (const lx of [X + 1, X + W - 3]) {
    rect(ctx, lx, Y + H - L, 2, L, WALNUT[2]);
    rect(ctx, lx, Y + H - 1, 2, 1, "#c9a74a");
  }
  rect(ctx, X, Y - L, W, H + 1, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, DARKWOOD[0]);
  const r = rng(31);
  for (let i = 0; i < 14; i++) rect(ctx, X + 2 + Math.floor(r() * (W - 4)), Y - L + 2 + Math.floor(r() * (H - 4)), 1, 3 + Math.floor(r() * 4), DARKWOOD[1]);
  rect(ctx, X + 1, Y + H - L, W - 2, 2, DARKWOOD[2]);
  const ty = Y - L + 1;
  // monitor facing the chair (to the right)
  rect(ctx, X + 4, ty + 8, 4, 16, OUT);
  rect(ctx, X + 5, ty + 9, 2, 14, "#1c2230");
  rect(ctx, X + 7, ty + 9, 1, 14, "#6fb6e8");
  rect(ctx, X + 3, ty + 14, 2, 4, "#2b2b30");
  // keyboard, mouse, mug, lamp
  rect(ctx, X + 11, ty + 10, 3, 11, "#3a3a40");
  for (let yy = ty + 11; yy < ty + 20; yy += 2) rect(ctx, X + 12, yy, 1, 1, "#5a5a64");
  rect(ctx, X + 12, ty + 24, 2, 3, "#3a3a40");
  odisc(ctx, X + 13, ty + 4, 1, 1, "#c0392b");
  rect(ctx, X + 4, ty + 26, 7, 5, "#f4f0e2"); // notepad
  rect(ctx, X + 5, ty + 27, 5, 1, "#9aa");
  rect(ctx, X + 4, ty + 29, 5, 1, "#9aa");
  // little brass lamp
  rect(ctx, X + 3, ty + 1, 1, 2, "#c9a74a");
  rect(ctx, X + 2, ty - 5, 5, 4, OUT);
  rect(ctx, X + 3, ty - 4, 3, 2, "#fff0c4");
}

export function officeChair(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  // star base with wheels
  disc(ctx, cx + 1, Y + H - 2, 6, 2, "rgba(40,20,10,0.25)");
  rect(ctx, cx - 5, Y + H - 3, 11, 1, "#1a1a1d");
  rect(ctx, cx, Y + H - 5, 1, 4, "#1a1a1d");
  for (const dx of [-5, 0, 5]) rect(ctx, cx + dx, Y + H - 2, 2, 2, "#0d0d0f");
  rect(ctx, cx, Y + H - 8, 1, 4, "#555");
  // seat (faces the desk to the left)
  box(ctx, X, Y + 1, W - 2, H - 4, 7, "#2b2b30", "#1a1a1d");
  // mesh back on the right
  box(ctx, X + W - 4, Y, 3, H - 2, 17, "#232327", "#18181b");
  for (let yy = Y - 15; yy < Y + H - 19; yy += 2) rect(ctx, X + W - 3, yy, 1, 1, "#3a3a40");
  rect(ctx, X + 1, Y - 3, W - 5, 1, "#3a3a40"); // armrest
}

export function vanity(ctx: Ctx, s: Solid, double = false) {
  const { X, Y, W, H, L } = bounds(s);
  // a long-and-narrow vanity runs along the west wall; otherwise it sits on the back wall
  const onWestWall = H > W;
  if (onWestWall) {
    // mirror hung on the west wall, running the length of the vanity
    rect(ctx, X - 3, Y - L - 2, 4, H - 2, OUT);
    rect(ctx, X - 2, Y - L - 1, 2, H - 4, "#c9d6de");
    rect(ctx, X - 2, Y - L + 1, 1, 4, "#eef4f7");
  } else {
    // mirror on the back wall above
    rect(ctx, X + 4, Y - L - 16, W - 8, 13, OUT);
    rect(ctx, X + 5, Y - L - 15, W - 10, 11, "#c9d6de");
    rect(ctx, X + 6, Y - L - 14, 2, 4, "#eef4f7");
    rect(ctx, X + 8, Y - L - 14, 1, 1, "#eef4f7");
  }
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, WHITE[1], OAK[2]);
  cabinetFront(ctx, X + 1, Y + H - L + 1, W - 2, L - 2, OAK, Math.floor(W / 2));
  // basin(s), each with its faucet on the wall side
  const spots = onWestWall
    ? double
      ? [[X + Math.floor(W / 2) + 1, Y - L + Math.floor(H / 4) + 1], [X + Math.floor(W / 2) + 1, Y - L + Math.floor((3 * H) / 4) - 1]]
      : [[X + Math.floor(W / 2) + 1, Y - L + Math.floor(H / 2)]]
    : double
      ? [[X + Math.floor(W / 4), Y - L + 6], [X + Math.floor((3 * W) / 4), Y - L + 6]]
      : [[X + Math.floor(W / 2), Y - L + 6]];
  for (const [bx, by] of spots) {
    if (onWestWall) {
      odisc(ctx, bx, by, 2, 4, "#e6ecef");
      disc(ctx, bx, by, 1, 3, "#c9d3d8");
      rect(ctx, X + 1, by, 3, 1, STEEL[2]); // faucet reaching out from the wall
    } else {
      odisc(ctx, bx, by, 4, 2, "#e6ecef");
      disc(ctx, bx, by, 3, 1, "#c9d3d8");
      rect(ctx, bx, by - 5, 1, 3, STEEL[2]);
    }
  }
  rect(ctx, X + 2, Y - L + 3, 2, 3, "#8fb3c8"); // soap
  // hand towel with a holly print
  rect(ctx, X + W - 1, Y - L + 2, 3, 9, OUT);
  rect(ctx, X + W, Y - L + 3, 1, 7, "#a8282b");
}

/**
 * Toilet seen from above: tank against the wall on the `tank` side, an
 * elongated bowl with seat and water pointing out into the room.
 */
export function toilet(ctx: Ctx, s: Solid, tank: "N" | "S" | "W" = "S") {
  const { X, Y, W, H } = bounds(s);
  const lift = 4;
  rect(ctx, X + 2, Y + H, W - 2, 2, "rgba(40,20,10,0.18)"); // floor shadow
  const bowl = (cx: number, cy: number, rx: number, ry: number) => {
    disc(ctx, cx, cy + 2, rx + 1, ry + 1, OUT); // base
    disc(ctx, cx, cy + 1, rx, ry, WHITE[2]);
    odisc(ctx, cx, cy, rx, ry, WHITE[0]); // seat rim
    disc(ctx, cx, cy, rx - 1, ry - 1, "#e8eef1"); // seat ring
    disc(ctx, cx, cy, Math.max(1, rx - 2), Math.max(1, ry - 2), "#a9d4e8"); // water
  };
  if (tank === "W") {
    const tw = 4;
    const cy = Y + Math.floor(H / 2) - lift;
    bowl(X + tw + Math.floor((W - tw) / 2), cy, Math.floor((W - tw) / 2) + 1, Math.floor(H / 2) - 2);
    box(ctx, X, Y + 1, tw + 1, H - 2, lift + 6, WHITE[1], WHITE[2]);
    rect(ctx, X + 1, Y - lift - 3, tw - 1, 1, WHITE[2]); // lid seam
    rect(ctx, X + 2, Y - lift - 4, 1, 2, STEEL[2]); // flush handle
  } else {
    const th = 4;
    const ty = tank === "N" ? Y : Y + H - th;
    const by = tank === "N" ? Y + th + Math.floor((H - th) / 2) : Y + Math.floor((H - th) / 2);
    const drawTank = () => {
      box(ctx, X, ty + th, W, th, lift + 7, WHITE[1], WHITE[2]);
      rect(ctx, X + 1, ty + th - lift - 5, W - 2, 1, WHITE[2]); // lid seam
      rect(ctx, X + 2, ty + th - lift - 6, 2, 1, STEEL[2]); // flush handle
    };
    // draw back-to-front so whichever part is nearer the camera goes on top
    if (tank === "N") drawTank();
    bowl(X + Math.floor(W / 2), by - lift, Math.floor(W / 2) - 1, Math.floor((H - th) / 2) + 1);
    if (tank === "S") drawTank();
  }
}
