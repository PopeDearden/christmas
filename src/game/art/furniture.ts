// Furniture sprites. Each takes the solid it represents and draws it in the
// oblique view: footprint on the floor, top face raised by its height.
import type { Solid } from "../houseMap";
import { OUT, box, cylinder, disc, odisc, rect, rng, shadow, type Ctx } from "./draw";
import { bounds } from "./walls";
import { bow, bulb, stocking } from "./decor";

// palette
const GREY = ["#a39d95", "#8c867f", "#746e68", "#5c5752"]; // couch light -> dark
const CREAM = ["#f3ead8", "#e2d4b6", "#c9b893", "#a8966f"];
const WALNUT = ["#6b4430", "#583624", "#47291b", "#36200f"];
const CHERRY = ["#d4643a", "#c4512a", "#a8401f", "#7f2f17"];
const DARKWOOD = ["#6e4a32", "#5b3a26", "#4a2e1d", "#3a2316"];
const OAK = ["#d9a066", "#c98f55", "#b07842", "#8e5e31"];
const STEEL = ["#eef1f3", "#cfd4d8", "#aab1b7", "#868d94"];
const WHITE = ["#ffffff", "#f1f1ee", "#dcdcd7", "#bdbdb6"];
const COUNTER = "#2f2f34";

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

export function couchBack(ctx: Ctx, s: Solid) {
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
  rect(ctx, X + 1, seatTop, W - 2, 1, "#b5afa7");
  for (let xx = X + 2; xx < X + W - 2; xx += 2) rect(ctx, xx, Y + H - 6, 1, 1, GREY[3]);
  // left arm
  box(ctx, X, Y + 1, 7, H - 1, 10, GREY[1], GREY[2]);
  rect(ctx, X + 1, Y - 8, 5, 1, "#b5afa7");
  // throw pillows: plaid red and green
  pillow(ctx, X + 9, Y - 6, "#a8282b", "#d9b25c");
  pillow(ctx, X + 22, Y - 6, "#2f6b3a", "#c0392b");
  pillow(ctx, X + W - 34, Y - 6, "#e9dcc0", "#a8282b");
  // knit throw blanket over the corner
  rect(ctx, X + W - 16, Y - 2, 10, 9, OUT);
  rect(ctx, X + W - 15, Y - 1, 8, 7, "#c9b893");
  for (let i = 0; i < 4; i++) rect(ctx, X + W - 15, Y + i * 2, 8, 1, "#b39f78");
}

function pillow(ctx: Ctx, x: number, y: number, c: string, stripe: string) {
  rect(ctx, x, y, 9, 8, OUT);
  rect(ctx, x + 1, y + 1, 7, 6, c);
  rect(ctx, x + 1, y + 3, 7, 1, stripe);
  rect(ctx, x + 4, y + 1, 1, 6, stripe);
  rect(ctx, x + 1, y + 1, 7, 1, "rgba(255,255,255,0.25)");
}

export function couchSide(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  shadow(ctx, X, Y, W, H);
  // backrest along the right side
  box(ctx, X + W - 7, Y - 2, 7, H + 2, 14, GREY[1], GREY[2]);
  for (let yy = Y - 10; yy < Y + H - 16; yy += 8) rect(ctx, X + W - 4, yy, 1, 1, GREY[3]);
  // seat
  box(ctx, X, Y - 1, W - 6, H - 6, 6, GREY[0], GREY[2]);
  for (const k of [1, 2]) rect(ctx, X + 1, Y - 7 + Math.round(((H - 7) * k) / 3), W - 8, 1, GREY[2]);
  rect(ctx, X + 1, Y - 6, 1, H - 8, "#b5afa7");
  // arm at the near end
  box(ctx, X, Y + H - 7, W, 7, 10, GREY[1], GREY[2]);
  rect(ctx, X + 1, Y + H - 16, W - 2, 1, "#b5afa7");
  pillow(ctx, X + W - 15, Y + 22, "#a8282b", "#d9b25c");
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

function cabinetFront(ctx: Ctx, x: number, y: number, w: number, h: number, wood: string[], doorW: number) {
  rect(ctx, x, y, w, h, wood[2]);
  for (let dx = 0; dx + 2 < w; dx += doorW) {
    const dw = Math.min(doorW - 1, w - dx);
    rect(ctx, x + dx, y, dw, h - 1, wood[1]);
    rect(ctx, x + dx, y, 1, h - 1, wood[0]);
    rect(ctx, x + dx + dw - 2, y + 1, 1, 2, STEEL[1]);
  }
  rect(ctx, x, y + h - 1, w, 1, wood[3]);
}

function counterTop(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  rect(ctx, x, y, w, h, COUNTER);
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 8; i++) rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, r() < 0.5 ? "#45454d" : "#26262b");
  rect(ctx, x, y, w, 1, "#4c4c55");
}

export function sinkCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  counterTop(ctx, X + 1, Y - L + 1, W - 2, H - 1, 5);
  rect(ctx, X + 1, Y + H - L, W - 2, 1, "#1d1d21");
  cabinetFront(ctx, X + 1, Y + H - L + 1, W - 2, L - 2, CHERRY, 9);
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

export function tallCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  // base cabinets: white top, dark wood fronts
  box(ctx, X, Y, W, H, L, WHITE[1], DARKWOOD[1]);
  const ty = Y - L + 1;
  rect(ctx, X + 1, ty, 3, H - 1, DARKWOOD[1]);
  for (let yy = ty + 4; yy < ty + H - 4; yy += 10) {
    rect(ctx, X + 1, yy, 3, 1, DARKWOOD[3]);
    rect(ctx, X + 2, yy + 3, 1, 3, STEEL[1]);
  }
  cabinetFront(ctx, X + 1, Y + H - L, W - 2, L - 1, DARKWOOD, 6);
  // countertop things: coffee maker, fruit bowl
  rect(ctx, X + 4, ty + 8, 6, 8, OUT);
  rect(ctx, X + 5, ty + 9, 4, 6, "#2b2b30");
  rect(ctx, X + 5, ty + 12, 2, 2, "#6a3b1e");
  odisc(ctx, X + 7, ty + 40, 3, 2, "#e8e2d4");
  for (const [dx, dy] of [[-1, -1], [1, 0], [0, 1]]) rect(ctx, X + 7 + dx, ty + 40 + dy, 2, 1, "#f39c12");
  // tall upper cabinets against the wall
  const ux = X + W - 6, uL = L + 14;
  box(ctx, ux, Y, 6, H, uL, OAK[2], OAK[1]);
  for (let yy = Y - uL + 1; yy < Y + H - uL; yy += 12) rect(ctx, ux + 1, yy, 4, 1, OAK[3]);
  cabinetFront(ctx, ux + 1, Y + H - uL, 4, uL - L - 1, OAK, 5);
}

export function island(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 1, OUT);
  rect(ctx, X, Y - L, W, H - 1, "#f6f6f3");
  const r = rng(3);
  for (let i = 0; i < 10; i++) {
    let vx = X + 2 + Math.floor(r() * (W - 4)), vy = Y - L + 1 + Math.floor(r() * (H - 4));
    for (let k = 0; k < 5; k++) { rect(ctx, vx, vy, 1, 1, "#dcdcd8"); vx += 1; vy += r() < 0.5 ? 1 : 0; }
  }
  rect(ctx, X, Y + H - L - 1, W, 1, "#d6d6d1");
  rect(ctx, X, Y + H - L, W, L, DARKWOOD[2]);
  for (let xx = X + 1; xx < X + W; xx += 3) rect(ctx, xx, Y + H - L + 1, 1, L - 2, DARKWOOD[3]);
  rect(ctx, X + 3, Y + H - L + 2, W - 6, 1, STEEL[2]);
  // bowl of clementines + poinsettia
  odisc(ctx, X + 9, Y - L + 12, 4, 3, "#ffffff");
  for (const [dx, dy] of [[-2, -1], [1, -1], [-1, 1], [2, 0]]) rect(ctx, X + 9 + dx, Y - L + 12 + dy, 2, 2, "#f39c12");
  odisc(ctx, X + 19, Y - L + 26, 4, 3, "#c0392b");
  rect(ctx, X + 18, Y - L + 25, 2, 2, "#ffd23f");
  rect(ctx, X + 15, Y - L + 28, 2, 1, "#2f6b3a");
  rect(ctx, X + 22, Y - L + 27, 2, 1, "#2f6b3a");
}

export function fridgeOven(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, DARKWOOD[1], DARKWOOD[1]);
  const fy = Y + H - L;
  // tall oven cabinet on the left
  const ow = 18;
  rect(ctx, X + 1, fy, ow, L - 1, DARKWOOD[1]);
  for (let xx = X + 2; xx < X + ow; xx += 3) rect(ctx, xx, fy + 1, 1, L - 3, DARKWOOD[2]);
  rect(ctx, X + 3, fy + 7, ow - 4, 11, OUT);
  rect(ctx, X + 4, fy + 8, ow - 6, 2, "#3a3a40"); // controls
  rect(ctx, X + 5, fy + 8, 3, 1, "#59d1ff");
  rect(ctx, X + 4, fy + 11, ow - 6, 6, "#151518");
  rect(ctx, X + 5, fy + 12, ow - 8, 4, "#3a2a1c");
  rect(ctx, X + 6, fy + 13, 3, 1, "#ff9a2e");
  rect(ctx, X + 4, fy + 10, ow - 6, 1, STEEL[1]);
  rect(ctx, X + 3, fy + 20, ow - 4, L - 22, DARKWOOD[0]);
  // stainless French-door fridge on the right
  const rx = X + ow + 1, rw = W - ow - 2;
  rect(ctx, rx, fy, rw, L - 1, OUT);
  rect(ctx, rx + 1, fy, rw - 2, L - 2, STEEL[1]);
  rect(ctx, rx + 1, fy, rw - 2, 1, STEEL[0]);
  rect(ctx, rx + Math.floor(rw / 2), fy, 1, L - 9, STEEL[3]);
  rect(ctx, rx + 1, fy + L - 9, rw - 2, 1, STEEL[3]);
  rect(ctx, rx + Math.floor(rw / 2) - 2, fy + 3, 1, 10, STEEL[3]);
  rect(ctx, rx + Math.floor(rw / 2) + 2, fy + 3, 1, 10, STEEL[3]);
  rect(ctx, rx + 4, fy + L - 6, rw - 8, 1, STEEL[3]);
  rect(ctx, rx + 3, fy + 4, 3, 5, "#3a3a40"); // water dispenser
  rect(ctx, rx + 2, fy + 1, 1, L - 4, "#ffffff");
  // a few fridge magnets / kid's drawing
  rect(ctx, rx + rw - 7, fy + 4, 4, 5, "#ffffff");
  rect(ctx, rx + rw - 6, fy + 5, 2, 2, "#c0392b");
  rect(ctx, rx + rw - 5, fy + 11, 1, 1, "#27ae60");
}

export function stairs(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H } = bounds(s);
  shadow(ctx, X, Y, W, H);
  const landing = 10, steps = 9;
  const stepW = Math.floor((W - landing) / steps);
  const runnerY = Math.floor(H / 2) - 6;
  const railTops: [number, number][] = [];
  const col = (x: number, w: number, lift: number, first: boolean) => {
    rect(ctx, x, Y - lift, w + 1, H + lift, OUT);
    rect(ctx, x + 1, Y - lift + 1, w - 1, H - 1, "#f7f5f0");
    rect(ctx, x + 1, Y - lift + 1, w - 1, 1, "#ffffff");
    rect(ctx, x + w - 1, Y - lift + 1, 1, H - 1, "#e3ded4"); // nosing shadow
    // carpet runner continues across the tread edges
    rect(ctx, first ? x + 1 : x, Y - lift + 1 + runnerY, first ? w - 1 : w, 12, "#9b2226");
    rect(ctx, first ? x + 1 : x, Y - lift + 1 + runnerY, first ? w - 1 : w, 1, "#c0392b");
    rect(ctx, x + w - 1, Y - lift + 1 + runnerY, 1, 12, "#7f1b1f");
    rect(ctx, x + w - 1, Y - lift + 1 + runnerY + 11, 1, 1, "#d9b25c"); // stair rod end
    rect(ctx, x + 1, Y + H - lift, w - 1, lift - 1, "#e9e5dc");
    rect(ctx, x + 1, Y + H - lift, w - 1, 1, "#d2ccc0");
    railTops.push([x, Y + H - lift]);
  };
  // rises toward the left wall, landing on the right
  for (let k = 0; k < steps; k++) col(X + k * stepW, stepW, 4 + (steps - 1 - k) * 2, k === 0);
  col(X + steps * stepW, W - steps * stepW - 1, 3, false);
  // banister along the near edge
  for (const [x, y] of railTops) {
    rect(ctx, x + 2, y - 9, 1, 9, "#ffffff");
    rect(ctx, x + 3, y - 9, 1, 9, "#cfc9bd");
  }
  for (let i = 0; i < railTops.length; i++) {
    const [x, y] = railTops[i];
    const w = i < steps ? stepW : W - steps * stepW;
    rect(ctx, x, y - 11, w + 1, 2, WALNUT[2]);
    rect(ctx, x, y - 11, w + 1, 1, WALNUT[0]);
    // garland wrapped on the rail
    for (let k = 0; k < w; k += 2) rect(ctx, x + k, y - 9 + (k % 4 ? 1 : 0), 2, 1, "#2f6b3a");
    bulb(ctx, x + 2, y - 8, i, t);
  }
  rect(ctx, X - 1, railTops[0][1] - 14, 4, 14 + 2, OUT); // newel post
  rect(ctx, X, railTops[0][1] - 13, 2, 14, WALNUT[1]);
  bow(ctx, X + W - 4, railTops[railTops.length - 1][1] - 11);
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

export function vanity(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  // mirror on the wall above
  rect(ctx, X + 4, Y - L - 16, W - 8, 13, OUT);
  rect(ctx, X + 5, Y - L - 15, W - 10, 11, "#c9d6de");
  rect(ctx, X + 6, Y - L - 14, 2, 4, "#eef4f7");
  rect(ctx, X + 8, Y - L - 14, 1, 1, "#eef4f7");
  shadow(ctx, X, Y, W, H);
  box(ctx, X, Y, W, H, L, WHITE[1], OAK[2]);
  cabinetFront(ctx, X + 1, Y + H - L + 1, W - 2, L - 2, OAK, Math.floor(W / 2));
  odisc(ctx, X + Math.floor(W / 2), Y - L + 6, 4, 2, "#e6ecef");
  disc(ctx, X + Math.floor(W / 2), Y - L + 6, 3, 1, "#c9d3d8");
  rect(ctx, X + Math.floor(W / 2), Y - L + 1, 1, 3, STEEL[2]);
  rect(ctx, X + 2, Y - L + 3, 2, 3, "#8fb3c8"); // soap
  // hand towel with a holly print
  rect(ctx, X + W - 1, Y - L + 2, 3, 9, OUT);
  rect(ctx, X + W, Y - L + 3, 1, 7, "#a8282b");
}

export function toilet(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  disc(ctx, cx + 1, Y + H - 4, 6, 2, "rgba(40,20,10,0.2)");
  // bowl + lid seen from above (faces up, tank against the back wall below)
  cylinder(ctx, cx, Y + 2, 4, 4, 4, WHITE[0], WHITE[2]);
  disc(ctx, cx, Y + 2, 2, 2, "#cfe3ee");
  // tank
  box(ctx, X + 1, Y + H - 6, W - 2, 5, 10, WHITE[1], WHITE[2]);
  rect(ctx, X + 3, Y + H - 16, 2, 1, STEEL[2]);
}
