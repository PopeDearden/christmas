// Furniture sprites. Each takes the solid it represents and draws it in the
// oblique view: footprint on the floor, top face raised by its height.
// Drawn for 16 art px per foot; hardcoded offsets below are in those pixels.
import type { Solid } from "../houseMap";
import { OUT, px, disc, rect, rng, hash, type Ctx } from "./draw";
import { bounds } from "./walls";

// palette: 5-step ramps, highlight -> deepest shadow
type Ramp = readonly [string, string, string, string, string];
const GREY: Ramp = ["#b9b3ab", "#a39d95", "#8c867f", "#746e68", "#5c5752"];
const CREAM: Ramp = ["#fbf5e8", "#f0e5cc", "#dfcfae", "#c4b08a", "#a08c66"];
const WALNUT: Ramp = ["#85573d", "#6b4430", "#583624", "#47291b", "#311b10"];
const CHERRY: Ramp = ["#e27a4c", "#d4643a", "#c0512a", "#9e3f1f", "#742c15"];
const DARKWOOD: Ramp = ["#7d5a40", "#6e4a32", "#5b3a26", "#4a2e1d", "#352015"];
const OAK: Ramp = ["#ecb97f", "#d9a066", "#c98f55", "#b07842", "#8e5e31"];
const STEEL: Ramp = ["#ffffff", "#e3e7ea", "#c3c9ce", "#9ca3aa", "#737a82"];
const WHITE: Ramp = ["#ffffff", "#f6f5f1", "#e6e4de", "#cfccc4", "#aeaaa1"];
const TAN: Ramp = ["#f0dcb4", "#dfc394", "#cba977", "#ad8b5c", "#8a6b43"];
const BLACK: Ramp = ["#55555c", "#3c3c43", "#2b2b30", "#1e1e22", "#121214"];
const GREENS = ["#5fae5c", "#3f8a4a", "#2f6b3a", "#22552c", "#173d1f"];
const RED = "#c0392b", RED_D = "#8e1f1f", RED_L = "#e25a48", GOLD = "#e0b84c", GOLD_L = "#fff0a8";

const SHADE = (a: number) => `rgba(30,15,8,${a})`;
const flick = (t: number, i: number) => Math.sin(t / 70 + i * 1.9) + Math.sin(t / 43 + i * 3.1);

// ------------------------------------------------------------- helpers

/** Soft two-step contact shadow along the front and right of a footprint. */
function softShadow(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x + 2, y + h, w, 2, SHADE(0.26));
  rect(ctx, x + 4, y + h + 2, w - 2, 2, SHADE(0.12));
  rect(ctx, x + w, y + 3, 2, h - 1, SHADE(0.2));
  rect(ctx, x + w + 2, y + 5, 2, h - 3, SHADE(0.09));
}

/** Round contact shadow under legs/pots. */
function blob(ctx: Ctx, cx: number, cy: number, rx: number, ry: number) {
  disc(ctx, cx, cy, rx + 2, ry + 1, SHADE(0.1));
  disc(ctx, cx, cy, rx, ry, SHADE(0.16));
  disc(ctx, cx, cy, Math.max(1, rx - 3), Math.max(1, ry - 1), SHADE(0.12));
}

/** Oblique box with lit top rim, nosing highlight and a shaded front face. */
function sbox(ctx: Ctx, x: number, y: number, w: number, h: number, lift: number, top: Ramp, front: Ramp) {
  rect(ctx, x, y - lift, w, h + lift, OUT);
  rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, top[1]);
  rect(ctx, x + 1, y - lift + 1, w - 2, 1, top[0]);
  rect(ctx, x + 1, y - lift + 1, 1, h - 1, top[0]);
  rect(ctx, x + w - 2, y - lift + 2, 1, h - 2, top[2]);
  rect(ctx, x + 1, y + h - lift - 1, w - 2, 1, top[0]);
  if (lift > 1) {
    rect(ctx, x + 1, y + h - lift, w - 2, lift - 1, front[2]);
    rect(ctx, x + 1, y + h - lift, w - 2, 1, front[1]);
    if (lift > 4) rect(ctx, x + 1, y + h - 2, w - 2, 1, front[3]);
  }
}

/** Long streaky wood grain with the odd knot. */
function grain(ctx: Ctx, x: number, y: number, w: number, h: number, r: Ramp, seed: number, vertical = false) {
  const g = rng(seed);
  const n = Math.floor((w * h) / 22);
  for (let i = 0; i < n; i++) {
    const len = 4 + Math.floor(g() * 14);
    const c = g() < 0.45 ? r[0] : g() < 0.7 ? r[2] : r[3];
    if (vertical) {
      const yy = y + Math.floor(g() * (h - 2));
      rect(ctx, x + Math.floor(g() * w), yy, 1, Math.min(len, y + h - yy), c);
    } else {
      const xx = x + Math.floor(g() * (w - 2));
      rect(ctx, xx, y + Math.floor(g() * h), Math.min(len, x + w - xx), 1, c);
    }
  }
  for (let i = 0; i < Math.floor(n / 40); i++) {
    const kx = x + 3 + Math.floor(g() * (w - 6)), ky = y + 2 + Math.floor(g() * (h - 4));
    rect(ctx, kx - 1, ky, 3, 1, r[3]);
    rect(ctx, kx, ky, 1, 1, r[4]);
  }
}

/** Fine speckle for upholstery weave. */
function weave(ctx: Ctx, x: number, y: number, w: number, h: number, lite: string, dark: string, seed: number, density = 0.12) {
  const g = rng(seed);
  const n = Math.floor(w * h * density);
  for (let i = 0; i < n; i++) rect(ctx, x + Math.floor(g() * w), y + Math.floor(g() * h), 1, 1, g() < 0.5 ? lite : dark);
}

/** Puffy rounded cushion: lit top-left, shaded bottom-right, soft corners. */
function cushion(ctx: Ctx, x: number, y: number, w: number, h: number, r: Ramp, seed: number) {
  rect(ctx, x, y, w, h, r[1]);
  rect(ctx, x + 1, y + 1, w - 3, 2, r[0]);
  rect(ctx, x + 1, y + 1, 2, h - 4, r[0]);
  rect(ctx, x + w - 2, y + 1, 1, h - 1, r[2]);
  rect(ctx, x, y + h - 3, w, 2, r[2]);
  rect(ctx, x, y + h - 1, w, 1, r[3]);
  weave(ctx, x + 1, y + 1, w - 2, h - 2, r[0], r[2], seed, 0.04);
  for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) rect(ctx, cx, cy, 1, 1, r[3]);
}

/** Shaded vertical cylinder: side columns lit from the left. */
function shadedCyl(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, h: number, r: Ramp, top?: string) {
  disc(ctx, cx, cy + h, rx + 1, ry + 1, OUT);
  rect(ctx, cx - rx - 1, cy, rx * 2 + 3, h, OUT);
  for (let dx = -rx; dx <= rx; dx++) {
    const f = (dx + rx) / (2 * rx);
    const c = f < 0.12 ? r[1] : f < 0.35 ? r[0] : f < 0.6 ? r[1] : f < 0.85 ? r[2] : r[3];
    const yo = Math.round(ry * Math.sqrt(Math.max(0, 1 - (dx * dx) / ((rx + 0.5) * (rx + 0.5)))));
    rect(ctx, cx + dx, cy, 1, h + yo, c);
  }
  disc(ctx, cx, cy, rx + 1, ry + 1, OUT);
  disc(ctx, cx, cy, rx, ry, top ?? r[1]);
}

/** Twinkly 2x2 fairy light. */
const BULBS = ["#ff5a4e", "#ffd23f", "#5fd3ff", "#7dff8a", "#ff9ae8"];
function light(ctx: Ctx, x: number, y: number, i: number, t: number) {
  const on = Math.sin(t / 380 + i * 1.7) > -0.55;
  const c = BULBS[i % BULBS.length];
  if (on) rect(ctx, x - 1, y - 1, 4, 4, c + "40");
  rect(ctx, x, y, 2, 2, on ? c : "#5a4a3a");
  if (on) rect(ctx, x, y, 1, 1, "#ffffff");
}

/** Ribbon bow, ~7x6. */
function bow2(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 4, y - 2, 4, 4, OUT);
  rect(ctx, x + 1, y - 2, 4, 4, OUT);
  rect(ctx, x - 3, y - 1, 3, 2, RED);
  rect(ctx, x + 2, y - 1, 2, 2, RED);
  rect(ctx, x - 3, y - 1, 1, 1, RED_L);
  rect(ctx, x - 1, y - 1, 3, 3, OUT);
  rect(ctx, x, y, 1, 1, RED_D);
  rect(ctx, x - 2, y + 2, 2, 3, RED);
  rect(ctx, x + 1, y + 2, 2, 3, RED_D);
}

/** Knit stocking with fluffy cuff hanging from (x,y). */
function stocking2(ctx: Ctx, x: number, y: number, body: string, dark: string, stripe: string) {
  rect(ctx, x - 1, y - 1, 9, 17, OUT);
  rect(ctx, x - 1, y + 10, 14, 8, OUT);
  rect(ctx, x + 1, y + 11, 13, 6, OUT);
  rect(ctx, x, y + 3, 7, 13, body);
  rect(ctx, x, y + 11, 12, 6, body);
  rect(ctx, x + 6, y + 3, 1, 9, dark);
  rect(ctx, x, y + 16, 12, 1, dark);
  rect(ctx, x, y + 7, 7, 2, stripe);
  rect(ctx, x + 9, y + 11, 3, 5, stripe); // toe
  rect(ctx, x + 1, y + 4, 1, 1, "#ffffff80");
  rect(ctx, x - 1, y, 9, 4, "#f7f7f2"); // cuff
  rect(ctx, x - 1, y + 3, 9, 1, "#d9d6cc");
  rect(ctx, x, y, 2, 1, "#ffffff");
}

/** Leafy garland: a twist of greens from (x0,y) to (x1,y) or vertical. */
function garlandRun(ctx: Ctx, x: number, y: number, len: number, vertical: boolean, t: number, seed: number, thick = 5) {
  const g = rng(seed);
  for (let i = 0; i < len; i++) {
    const wob = Math.round(Math.sin(i / 3.1) * 1.2);
    for (let k = 0; k < thick; k++) {
      const c = k === 0 ? GREENS[4] : g() < 0.3 ? GREENS[0] : g() < 0.6 ? GREENS[1] : GREENS[2];
      if (g() < 0.82) {
        if (vertical) rect(ctx, x + k + wob, y + i, 1, 1, k === thick - 1 ? GREENS[3] : c);
        else rect(ctx, x + i, y + k + wob, 1, 1, k === thick - 1 ? GREENS[3] : c);
      }
    }
  }
  for (let i = 3, n = 0; i < len - 2; i += 9, n++) {
    if (vertical) light(ctx, x + 1 + (n & 1) * 2, y + i, n + seed, t);
    else light(ctx, x + i, y + 1 + (n & 1), n + seed, t);
  }
}

/** Poinsettia in a gold pot, centered at (cx,cy). */
function poinsettia(ctx: Ctx, cx: number, cy: number) {
  rect(ctx, cx - 4, cy + 2, 9, 5, OUT);
  rect(ctx, cx - 3, cy + 3, 7, 3, "#c9a74a");
  rect(ctx, cx - 3, cy + 3, 2, 3, GOLD_L);
  for (const [dx, dy] of [[-5, 0], [4, -1], [0, -5], [-3, -4], [3, -4], [-4, 2], [4, 2]]) {
    rect(ctx, cx + dx - 1, cy + dy - 1, 4, 3, OUT);
  }
  for (const [dx, dy, c] of [[-5, 0, GREENS[2]], [4, 2, GREENS[2]], [0, -5, RED], [-3, -4, RED_L], [3, -4, RED], [-4, 2, RED_D], [4, -1, RED]] as const) {
    rect(ctx, cx + dx, cy + dy, 2, 1, c);
  }
  disc(ctx, cx, cy - 1, 3, 2, RED);
  rect(ctx, cx - 2, cy - 2, 2, 1, RED_L);
  rect(ctx, cx, cy - 1, 1, 1, "#ffd23f");
  rect(ctx, cx + 1, cy - 2, 1, 1, "#ffd23f");
}

/** Small round bowl with clementines. */
function fruitBowl(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx + 1, cy + 4, 8, 3, SHADE(0.2));
  disc(ctx, cx, cy, 8, 5, OUT);
  disc(ctx, cx, cy, 7, 4, "#f4f1ea");
  disc(ctx, cx, cy + 1, 5, 3, "#d8d4ca");
  for (const [dx, dy] of [[-3, -1], [2, -2], [-1, 1], [3, 1], [0, -2]]) {
    rect(ctx, cx + dx - 1, cy + dy - 1, 4, 4, "#b8560a");
    rect(ctx, cx + dx - 1, cy + dy - 1, 3, 3, "#f39c12");
    rect(ctx, cx + dx - 1, cy + dy - 1, 1, 1, "#ffd27a");
  }
  rect(ctx, cx + 2, cy - 4, 2, 1, GREENS[1]);
}

/** Shaker-style cabinet doors (frame + recessed panel) and pulls. */
function cabinetFront(ctx: Ctx, x: number, y: number, w: number, h: number, wood: Ramp, doorW: number, pulls = STEEL) {
  rect(ctx, x, y, w, h, wood[3]);
  for (let dx = 0; dx + 4 < w; dx += doorW) {
    const dw = Math.min(doorW - 1, w - dx);
    const ex = x + dx;
    rect(ctx, ex, y, dw, h - 1, wood[1]);
    rect(ctx, ex, y, dw, 1, wood[0]);
    rect(ctx, ex, y, 1, h - 1, wood[0]);
    if (h > 8 && dw > 8) {
      rect(ctx, ex + 3, y + 3, dw - 6, h - 7, wood[2]);
      rect(ctx, ex + 3, y + 3, dw - 6, 1, wood[3]);
      rect(ctx, ex + 3, y + h - 5, dw - 6, 1, wood[0]);
      grain(ctx, ex + 4, y + 4, dw - 8, h - 9, wood, ex * 7 + y, true);
    }
    const hx = ex + dw - 4;
    rect(ctx, hx, y + 2, 2, Math.min(6, h - 4), OUT);
    rect(ctx, hx, y + 2, 1, Math.min(5, h - 5), pulls[1]);
    rect(ctx, hx, y + 2, 1, 1, pulls[0]);
  }
  rect(ctx, x, y + h - 1, w, 1, wood[4]);
}

/** Stone counter with mineral speckle and a few sparkly flecks. */
function speckleTop(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  rect(ctx, x, y, w, h, "#2f2f34");
  const g = rng(seed);
  for (let i = 0; i < (w * h) / 5; i++) {
    const v = g();
    rect(ctx, x + Math.floor(g() * w), y + Math.floor(g() * h), 1, 1, v < 0.45 ? "#41414a" : v < 0.9 ? "#232327" : "#8b8b96");
  }
  rect(ctx, x, y, w, 1, "#55555f");
  rect(ctx, x, y + h - 1, w, 1, "#4a4a53");
}

/** White quartz with soft grey veining. */
function quartz(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  rect(ctx, x, y, w, h, "#f6f6f3");
  const g = rng(seed);
  for (let i = 0; i < Math.max(3, (w * h) / 260); i++) {
    let vx = x + Math.floor(g() * w), vy = y + Math.floor(g() * h);
    const len = 8 + Math.floor(g() * 16);
    for (let k = 0; k < len; k++) {
      if (vx >= x && vx < x + w && vy >= y && vy < y + h) rect(ctx, vx, vy, 1, 1, k % 5 === 0 ? "#cfcfca" : "#e1e1dc");
      vx += 1;
      vy += g() < 0.45 ? 1 : 0;
    }
  }
  rect(ctx, x, y, w, 1, "#ffffff");
  rect(ctx, x, y, 1, h, "#ffffff");
}

// ------------------------------------------------------------- living room

export function fireplace(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H, L } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  // warm glow spilling onto the floor in front of the hearth
  const glow = 0.13 + 0.03 * Math.sin(t / 90);
  disc(ctx, X + W + 6, Y + H / 2 - L, 18, 30, `rgba(255,150,50,${glow.toFixed(3)})`);
  disc(ctx, X + W + 2, Y + H / 2 - L, 10, 20, `rgba(255,180,80,${(glow * 0.8).toFixed(3)})`);
  sbox(ctx, X, Y, W, H, L, TAN, TAN);
  grain(ctx, X + 2, Y + H - L + 2, W - 4, L - 4, TAN, 91);
  const tx = X + 1, ty = Y - L + 1, tw = W - 2, th = H - 1;

  // TV mounted on the wall, above/behind the mantel
  rect(ctx, tx, ty + 12, 12, th - 24, OUT);
  rect(ctx, tx + 1, ty + 13, 10, th - 26, "#151a26");
  for (let i = 0; i < th - 30; i++) {
    const v = i / (th - 30);
    rect(ctx, tx + 3, ty + 15 + i, 7, 1, v < 0.5 ? "#1c2434" : "#202a3e");
  }
  for (let i = 0; i < 14; i++) rect(ctx, tx + 3 + Math.floor(i / 3), ty + 18 + i, 2, 1, "#3a4a6a"); // glare
  rect(ctx, tx + 8, ty + 15, 1, th - 30, "#4d5f85");
  rect(ctx, tx + 2, ty + th - 14, 1, 1, "#ff4040"); // standby LED

  // mantel shelf
  const mx = tx + 13;
  rect(ctx, mx - 1, ty, 7, th, OUT);
  rect(ctx, mx, ty + 1, 5, th - 2, TAN[1]);
  rect(ctx, mx, ty + 1, 1, th - 2, TAN[0]);
  rect(ctx, mx + 4, ty + 1, 1, th - 2, TAN[3]);
  grain(ctx, mx + 1, ty + 2, 3, th - 4, TAN, 92, true);

  // tan surround with copper tile and the black insert
  const sx = tx + 19, sw = tw - 19;
  rect(ctx, sx, ty + 1, sw, th - 2, TAN[1]);
  rect(ctx, sx, ty + 1, 1, th - 2, TAN[0]);
  rect(ctx, sx + sw - 1, ty + 1, 1, th - 2, TAN[3]);
  const kx = sx + 3, ky = ty + 10, kw = sw - 5, kh = th - 20;
  rect(ctx, kx - 1, ky - 1, kw + 2, kh + 2, TAN[4]);
  rect(ctx, kx, ky, kw, kh, "#4a2a1c");
  const COPPER = ["#a86a44", "#9b5e3c", "#8a5236", "#7a462e"];
  for (let yy = 0; yy + 3 < kh; yy += 5) {
    for (let xx = (yy / 5) % 2 ? 2 : 0; xx + 3 < kw; xx += 5) {
      const c = COPPER[Math.floor(hash(xx * 13 + yy) * 4)];
      rect(ctx, kx + xx, ky + yy, 4, 4, c);
      rect(ctx, kx + xx, ky + yy, 4, 1, "#c4885c");
      rect(ctx, kx + xx + 3, ky + yy + 1, 1, 3, "#6a3a24");
    }
  }
  const fx = kx + 3, fy = ky + 12, fw = kw - 6, fh = kh - 24;
  rect(ctx, fx - 2, fy - 2, fw + 4, fh + 4, OUT);
  rect(ctx, fx - 1, fy - 1, fw + 2, fh + 2, "#2b2b30");
  rect(ctx, fx, fy, fw, fh, "#0d0907");
  // glowing back of the firebox
  for (let i = 0; i < fh; i += 2) rect(ctx, fx, fy + i, 2, 1, `rgba(255,120,40,${(0.25 + 0.15 * Math.sin(t / 110 + i)).toFixed(3)})`);
  // logs (bark + cut ends)
  for (const [ly, lh] of [[fy + 6, fh - 12], [fy + 10, fh - 22]]) {
    rect(ctx, fx + 1, ly, 4, lh, "#3a2414");
    rect(ctx, fx + 1, ly, 3, lh, "#6e4630");
    rect(ctx, fx + 1, ly, 1, lh, "#8a5a3a");
    rect(ctx, fx + 1, ly, 3, 2, "#c99a6a");
  }
  // flames lick toward the room
  for (let i = 0; i < fh - 4; i++) {
    const n = flick(t, i);
    const len = Math.max(1, Math.round(4 + n * 1.8 - Math.abs(i - fh / 2) / 8));
    const yy = fy + 2 + i;
    rect(ctx, fx + 4, yy, len + 1, 1, "#b8321a");
    rect(ctx, fx + 4, yy, len, 1, "#e8571e");
    if (len > 2) rect(ctx, fx + 4, yy, len - 2, 1, "#ffb22e");
    if (len > 4) rect(ctx, fx + 4, yy, len - 4, 1, "#fff2a6");
  }
  // embers drifting up out of the fire
  for (let i = 0; i < 5; i++) {
    const p = ((t / 900 + i * 0.21) % 1);
    const ex = fx + 5 + Math.round(p * (fw - 6));
    const ey = fy + 4 + Math.round(hash(i * 7 + Math.floor(t / 900 + i * 0.21)) * (fh - 8));
    rect(ctx, ex, ey, 1, 1, p < 0.6 ? "#ffcf5a" : "#e8571e");
  }
  // ember bed
  for (let i = 0; i < fh - 6; i += 2) rect(ctx, fx + 1 + (i % 4 === 0 ? 1 : 0), fy + 3 + i, 1, 1, Math.sin(t / 150 + i) > 0 ? "#ff6a1e" : "#a8321a");

  // garland along the mantel with lights, bows, stockings hanging off it
  garlandRun(ctx, mx, ty + 1, th - 2, true, t, 3);
  bow2(ctx, mx + 2, ty + 4);
  bow2(ctx, mx + 2, ty + Math.floor(th / 2));
  bow2(ctx, mx + 2, ty + th - 6);
  stocking2(ctx, X + W, ty + 18, RED, RED_D, "#f7f7f2");
  stocking2(ctx, X + W, ty + 42, "#27ae60", "#1b7a43", RED);
  stocking2(ctx, X + W, ty + 66, RED, RED_D, "#27ae60");
}

export function sideboard(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  sbox(ctx, X, Y, W, H, L, OAK, OAK);
  const ty = Y - L + 1;
  grain(ctx, X + 2, ty + 2, W - 9, H - 4, OAK, 41, true);
  // carved door fronts seen along its east edge
  rect(ctx, X + W - 7, ty + 1, 1, H - 3, OAK[4]);
  rect(ctx, X + W - 6, ty + 1, 5, H - 3, OAK[3]);
  for (let yy = ty + 4; yy < ty + H - 6; yy += 14) {
    rect(ctx, X + W - 5, yy, 3, 11, OAK[2]);
    rect(ctx, X + W - 5, yy, 3, 1, OAK[1]);
    rect(ctx, X + W - 4, yy + 4, 1, 3, GOLD);
    rect(ctx, X + W - 4, yy + 4, 1, 1, GOLD_L);
  }
  // front: ornate panel with brass pull
  const fy = Y + H - L + 1;
  rect(ctx, X + 3, fy + 1, W - 6, L - 5, OAK[4]);
  rect(ctx, X + 4, fy + 2, W - 8, L - 7, OAK[1]);
  rect(ctx, X + 6, fy + 4, W - 12, L - 11, OAK[2]);
  rect(ctx, X + 6, fy + 4, W - 12, 1, OAK[3]);
  rect(ctx, X + 4, fy + 2, W - 8, 1, OAK[0]);
  disc(ctx, X + Math.floor(W / 2), fy + Math.floor(L / 2) - 1, 1, 1, GOLD);
  rect(ctx, X + 1, Y + H - 2, 2, 2, OAK[4]); // feet
  rect(ctx, X + W - 3, Y + H - 2, 2, 2, OAK[4]);
  // brass lamp with a glowing shade
  const lx = X + 10;
  disc(ctx, lx, ty + 8, 5, 2, OUT);
  disc(ctx, lx, ty + 8, 4, 1, "#c9a74a");
  rect(ctx, lx - 1, ty - 6, 3, 14, OUT);
  rect(ctx, lx, ty - 5, 1, 13, GOLD);
  rect(ctx, lx - 7, ty - 18, 15, 12, OUT);
  rect(ctx, lx - 6, ty - 17, 13, 10, "#fff0c4");
  rect(ctx, lx - 6, ty - 17, 13, 1, "#fffbe8");
  rect(ctx, lx + 3, ty - 16, 4, 9, "#efd9a0");
  rect(ctx, lx - 6, ty - 8, 13, 1, "#e6c98a");
  disc(ctx, lx, ty - 2, 12, 6, "rgba(255,230,150,0.12)");
  // mini poinsettia and a stack of cards
  poinsettia(ctx, X + 11, ty + 30);
  rect(ctx, X + 5, ty + 39, 9, 6, OUT);
  rect(ctx, X + 6, ty + 40, 7, 4, "#f7f2e2");
  rect(ctx, X + 6, ty + 40, 7, 1, RED);
}

/** Throw pillow with a plaid or stripe, slightly squashed. */
function pillow(ctx: Ctx, x: number, y: number, c: string, d: string, stripe: string) {
  rect(ctx, x + 1, y, 16, 15, OUT);
  rect(ctx, x, y + 1, 18, 13, OUT);
  rect(ctx, x + 1, y + 1, 16, 13, c);
  rect(ctx, x + 1, y + 6, 16, 2, stripe);
  rect(ctx, x + 8, y + 1, 2, 13, stripe);
  rect(ctx, x + 1, y + 11, 16, 1, stripe);
  rect(ctx, x + 1, y + 12, 16, 2, d);
  rect(ctx, x + 15, y + 1, 2, 13, d);
  rect(ctx, x + 2, y + 1, 12, 1, "rgba(255,255,255,0.3)");
  rect(ctx, x + 1, y + 2, 1, 9, "rgba(255,255,255,0.2)");
  rect(ctx, x + 8, y + 6, 2, 2, d); // button
}

/** Chunky cable-knit throw draped over a cushion. */
function blanket(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x, y, w, h, OUT);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, CREAM[2]);
  for (let yy = y + 1; yy < y + h - 1; yy += 2) {
    for (let xx = x + 1 + ((yy - y) % 4 === 1 ? 0 : 1); xx < x + w - 1; xx += 3) rect(ctx, xx, yy, 2, 1, CREAM[1]);
  }
  for (let xx = x + 5; xx < x + w - 3; xx += 7) rect(ctx, xx, y + 1, 1, h - 2, CREAM[3]); // cables
  rect(ctx, x + 1, y + h - 3, w - 2, 2, CREAM[3]);
  for (let xx = x + 1; xx < x + w - 1; xx += 2) rect(ctx, xx, y + h, 1, 2, CREAM[3]); // fringe
}

export function couchBack(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  // backrest
  sbox(ctx, X, Y, W, 14, 28, GREY, GREY);
  weave(ctx, X + 1, Y - 13, W - 2, 26, GREY[1], GREY[3], 51, 0.05);
  rect(ctx, X + 1, Y - 14, W - 2, 1, GREY[0]);
  // diamond tufting with dimpled buttons
  for (let row = 0; row < 2; row++) {
    for (let xx = X + 20 + row * 8; xx < X + W - 6; xx += 16) {
      const yy = Y - 6 + row * 9;
      rect(ctx, xx - 1, yy - 1, 3, 3, GREY[2]);
      rect(ctx, xx, yy, 1, 1, GREY[4]);
      rect(ctx, xx - 1, yy - 1, 1, 1, GREY[0]);
      rect(ctx, xx - 4, yy + 2, 3, 1, GREY[2]);
      rect(ctx, xx + 2, yy + 2, 3, 1, GREY[2]);
    }
  }
  // seat cushions
  sbox(ctx, X, Y + 14, W, H - 14, 12, GREY, GREY);
  const seatTop = Y + 3, seatH = H - 17;
  const cw = Math.floor((W - 16) / 3);
  for (let k = 0; k < 3; k++) cushion(ctx, X + 14 + k * cw + 1, seatTop, k === 2 ? W - 16 - 2 * cw - 1 : cw - 1, seatH, GREY, 60 + k);
  for (let k = 1; k < 3; k++) rect(ctx, X + 14 + k * cw, seatTop, 1, seatH, GREY[4]);
  for (let xx = X + 2; xx < X + W - 2; xx += 4) rect(ctx, xx, Y + H - 8, 2, 1, GREY[3]); // welt seam
  rect(ctx, X + 1, Y + H - 10, W - 2, 1, GREY[1]);
  // left arm, rolled
  sbox(ctx, X, Y + 2, 14, H - 2, 20, GREY, GREY);
  rect(ctx, X + 2, Y - 17, 9, 2, GREY[0]);
  weave(ctx, X + 1, Y - 17, 12, 40, GREY[0], GREY[2], 52, 0.05);
  // throw pillows: plaid red and green
  pillow(ctx, X + 18, Y - 12, "#a8282b", "#7a1a1d", "#d9b25c");
  pillow(ctx, X + 44, Y - 12, "#2f6b3a", "#1f4a28", RED_L);
  pillow(ctx, X + W - 66, Y - 12, "#e9dcc0", "#c4b08a", "#a8282b");
  // knit throw blanket over the corner
  blanket(ctx, X + W - 32, Y - 6, 20, 20);
}

export function couchSide(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  // backrest along the right side
  sbox(ctx, X + W - 14, Y - 4, 14, H + 4, 28, GREY, GREY);
  weave(ctx, X + W - 13, Y - 31, 12, H + 4, GREY[0], GREY[2], 53, 0.05);
  for (let row = 0; row < 2; row++) {
    for (let yy = Y - 14 + row * 8; yy < Y + H - 34; yy += 16) {
      const xx = X + W - 10 + row * 5;
      rect(ctx, xx - 1, yy - 1, 3, 3, GREY[2]);
      rect(ctx, xx, yy, 1, 1, GREY[4]);
    }
  }
  // seat
  sbox(ctx, X, Y - 2, W - 12, H - 12, 12, GREY, GREY);
  const ch = Math.floor((H - 16) / 2);
  for (let k = 0; k < 2; k++) cushion(ctx, X + 2, Y - 13 + k * ch, W - 16, ch - 1, GREY, 70 + k);
  rect(ctx, X + 2, Y - 13 + ch - 1, W - 16, 1, GREY[4]);
  // arm at the near end
  sbox(ctx, X, Y + H - 14, W, 14, 20, GREY, GREY);
  rect(ctx, X + 2, Y + H - 33, W - 4, 2, GREY[0]);
  weave(ctx, X + 1, Y + H - 33, W - 2, 32, GREY[0], GREY[2], 54, 0.05);
  for (let xx = X + 2; xx < X + W - 2; xx += 4) rect(ctx, xx, Y + H - 4, 2, 1, GREY[3]);
  pillow(ctx, X + W - 32, Y + 38, "#a8282b", "#7a1a1d", "#d9b25c");
}

export function swivel(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  blob(ctx, cx + 3, Y + H - 3, 18, 5);
  // dark swivel base peeking out below
  disc(ctx, cx, Y + H - 6, 9, 3, OUT);
  disc(ctx, cx, Y + H - 6, 8, 2, "#5c5852");
  rect(ctx, cx - 6, Y + H - 7, 4, 1, "#8a857e");
  // barrel body; the opening faces away from us (toward the couch)
  shadedCyl(ctx, cx, Y + 12, 18, 11, 16, WHITE, WHITE[1]);
  weave(ctx, cx - 17, Y + 14, 34, 22, WHITE[0], WHITE[3], X, 0.18); // sherpa
  rect(ctx, cx - 18, Y + 28, 37, 1, WHITE[3]); // base welt
  // rim of the back
  disc(ctx, cx, Y + 12, 17, 10, WHITE[0]);
  // hollow and seat cushion, shifted toward the open (north) side
  disc(ctx, cx, Y + 10, 13, 7, OUT);
  disc(ctx, cx, Y + 10, 12, 6, WHITE[3]);
  disc(ctx, cx, Y + 9, 11, 4, WHITE[4]);
  disc(ctx, cx, Y + 7, 10, 4, WHITE[2]);
  disc(ctx, cx, Y + 6, 8, 3, WHITE[1]);
  rect(ctx, cx - 6, Y + 4, 6, 1, WHITE[0]);
  // inner face of the curved back, in shade
  for (let dx = -11; dx <= 11; dx++) {
    const yo = Math.round(5 * Math.sqrt(1 - (dx * dx) / 144));
    rect(ctx, cx + dx, Y + 10 + yo - 2, 1, 2, dx < 0 ? WHITE[3] : WHITE[4]);
  }
  // sherpa curls on the rim
  for (let i = -15; i <= 15; i += 3) {
    const yo = Math.round(10 * Math.sqrt(1 - (i * i) / 300));
    rect(ctx, cx + i, Y + 12 + yo - 1, 2, 1, WHITE[2]);
  }
  rect(ctx, cx - 14, Y + 8, 3, 1, "#ffffff");
}

export function plant(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  blob(ctx, cx + 3, Y + H - 4, 13, 4);
  // black planter
  shadedCyl(ctx, cx, Y + H - 20, 9, 4, 14, BLACK, "#2a1c14");
  disc(ctx, cx, Y + H - 20, 7, 3, "#3a2618");
  for (let i = 0; i < 6; i++) rect(ctx, cx - 5 + i * 2, Y + H - 21 + (i & 1), 1, 1, "#4e3422"); // soil
  rect(ctx, cx - 9, Y + H - 19, 19, 1, BLACK[0]);
  // slim trunk with side branches
  rect(ctx, cx - 1, Y - 26, 3, H + 6, OUT);
  rect(ctx, cx, Y - 25, 1, H + 4, "#6b4a2c");
  for (const [bx, by, dir] of [[cx, Y - 12, -1], [cx, Y - 20, 1], [cx, Y - 4, 1]]) {
    for (let k = 1; k < 8; k++) rect(ctx, bx + dir * k, by - Math.floor(k / 2), 1, 1, "#5a3a22");
  }
  // ficus canopy: small glossy leaves lit from the upper-left
  const cy = Y - 26, rx = 17, ry = 24;
  const leaves: [number, number][] = [];
  const g = rng(7);
  for (let i = 0; i < 180; i++) {
    const a = g() * Math.PI * 2, d = Math.sqrt(g());
    leaves.push([cx + Math.round(Math.cos(a) * d * rx), cy + Math.round(Math.sin(a) * d * ry)]);
  }
  for (const [lx, ly] of leaves) rect(ctx, lx - 2, ly - 1, 5, 4, OUT);
  leaves.forEach(([lx, ly], i) => {
    const lit = ((lx - cx) / rx + (ly - cy) / ry) / 2;
    const k = lit < -0.35 ? 0 : lit < 0 ? 1 : lit < 0.35 ? 2 : 3;
    rect(ctx, lx - 1, ly, 3, 2, GREENS[k]);
    rect(ctx, lx + 1, ly + 1, 1, 1, GREENS[Math.min(4, k + 1)]);
    if (k <= 1 && i % 3 === 0) rect(ctx, lx - 1, ly, 1, 1, "#8fd98a");
  });
}

// ----------------------------------------------------------------- dining

/** Place setting: gold charger, white plate, red napkin, silverware. */
function setting(ctx: Ctx, cx: number, cy: number, flip: boolean) {
  disc(ctx, cx + 1, cy + 1, 7, 5, SHADE(0.18));
  disc(ctx, cx, cy, 7, 5, "#a8862e");
  disc(ctx, cx, cy, 6, 4, GOLD);
  disc(ctx, cx, cy, 5, 3, "#d9d6cc");
  disc(ctx, cx, cy, 4, 2, "#ffffff");
  rect(ctx, cx - 3, cy - 2, 3, 1, "#ffffff");
  rect(ctx, cx - 1, cy - 1, 3, 2, RED); // folded napkin
  rect(ctx, cx - 1, cy - 1, 1, 1, RED_L);
  rect(ctx, cx - 10, cy - 3, 1, 7, STEEL[2]); // fork
  rect(ctx, cx - 10, cy - 3, 1, 2, STEEL[0]);
  rect(ctx, cx + 10, cy - 3, 1, 7, STEEL[2]); // knife
  rect(ctx, cx + 10, cy - 3, 1, 3, STEEL[0]);
  const gy = flip ? cy + 5 : cy - 6;
  rect(ctx, cx + 7, gy, 3, 3, "#cfe3ee80"); // glass
  rect(ctx, cx + 7, gy, 1, 1, "#ffffff");
}

export function table(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X + 3, Y + H - 2, W, 3, SHADE(0.24));
  rect(ctx, X + 6, Y + H + 1, W - 6, 2, SHADE(0.1));
  // tapered legs
  for (const lx of [X + 3, X + W - 10, X + Math.floor(W / 2) - 3]) {
    rect(ctx, lx - 1, Y + H - L, 8, L + 1, OUT);
    rect(ctx, lx, Y + H - L, 6, L, WALNUT[2]);
    rect(ctx, lx, Y + H - L, 2, L, WALNUT[1]);
    rect(ctx, lx + 5, Y + H - L, 1, L, WALNUT[4]);
  }
  rect(ctx, X, Y - L, W, H + 5, OUT);
  // apron
  rect(ctx, X + 1, Y + H - L, W - 2, 4, WALNUT[3]);
  rect(ctx, X + 1, Y + H - L, W - 2, 1, WALNUT[1]);
  // top with grain, split into three leaves
  const ty = Y - L + 1, th = H - 1;
  rect(ctx, X + 1, ty, W - 2, th, WALNUT[1]);
  grain(ctx, X + 2, ty + 1, W - 4, th - 2, WALNUT, 11);
  rect(ctx, X + 1, ty, W - 2, 1, WALNUT[0]);
  rect(ctx, X + 1, ty + th - 1, W - 2, 1, WALNUT[0]);
  for (const k of [1, 2]) {
    rect(ctx, X + Math.round((W * k) / 3), ty, 1, th, WALNUT[4]);
    rect(ctx, X + Math.round((W * k) / 3) + 1, ty, 1, th, WALNUT[0]);
  }
  // soft sheen from the chandelier
  disc(ctx, X + Math.floor(W / 2) - 20, ty + 10, 26, 4, "rgba(255,240,210,0.07)");
  // plaid runner down the middle with tassels
  const ry = ty + Math.floor(th / 2) - 8;
  rect(ctx, X + 10, ry - 1, W - 20, 18, OUT);
  rect(ctx, X + 11, ry, W - 22, 16, "#9b2226");
  for (let xx = X + 14; xx < X + W - 12; xx += 10) rect(ctx, xx, ry, 2, 16, "#7f1b1f");
  for (let yy = ry + 3; yy < ry + 15; yy += 6) rect(ctx, X + 11, yy, W - 22, 1, "#7f1b1f");
  rect(ctx, X + 11, ry + 1, W - 22, 1, "#d9b25c");
  rect(ctx, X + 11, ry + 14, W - 22, 1, "#d9b25c");
  rect(ctx, X + 11, ry, W - 22, 1, "#c03a3e");
  for (let yy = ry + 1; yy < ry + 16; yy += 3) {
    rect(ctx, X + 8, yy, 3, 1, "#d9b25c");
    rect(ctx, X + W - 11, yy, 3, 1, "#d9b25c");
  }
  // place settings, one per chair
  for (const ft of [21.3, 23.8, 26.2, 28.7]) {
    const cx = px(ft) - 0;
    setting(ctx, cx, ty + 9, false);
    setting(ctx, cx, ty + th - 10, true);
  }
  setting(ctx, X + 16, ry + 8, false);
  setting(ctx, X + W - 17, ry + 8, true);
  // greenery centerpiece with berries, pinecones and taper candles
  const cx = X + Math.floor(W / 2);
  garlandRun(ctx, cx - 36, ry + 5, 72, false, t, 9, 6);
  for (const k of [-26, -8, 14, 30]) {
    rect(ctx, cx + k, ry + 6, 2, 2, "#e74c3c");
    rect(ctx, cx + k + 3, ry + 8, 2, 2, "#c0392b");
  }
  for (const k of [-18, 6, 22]) {
    rect(ctx, cx + k - 1, ry + 6, 5, 4, OUT);
    rect(ctx, cx + k, ry + 7, 3, 2, "#7a4a2a");
    rect(ctx, cx + k, ry + 7, 1, 1, "#a8724a");
  }
  [-24, 0, 24].forEach((k, i) => {
    const bx = cx + k;
    disc(ctx, bx, ry + 6, 3, 2, OUT);
    disc(ctx, bx, ry + 6, 2, 1, GOLD);
    rect(ctx, bx - 2, ry - 8, 4, 15, OUT);
    rect(ctx, bx - 1, ry - 7, 2, 13, "#f7f2e2");
    rect(ctx, bx - 1, ry - 7, 1, 13, "#ffffff");
    const f = flick(t, i);
    disc(ctx, bx, ry - 11, 5, 5, "rgba(255,200,90,0.14)");
    rect(ctx, bx - 1, ry - 11, 2, 3, f > 0 ? "#ffb22e" : "#ff8a2e");
    rect(ctx, bx, ry - 12 - (f > 0.8 ? 1 : 0), 1, 2, "#fff2a6");
  });
}

/** Upholstered dining chair; `facing` is the direction the sitter looks. */
export function chair(ctx: Ctx, s: Solid, facing: "N" | "S" | "E" | "W") {
  const { X, Y, W, H } = bounds(s);
  rect(ctx, X + 2, Y + H - 1, W, 2, SHADE(0.22));
  rect(ctx, X + 4, Y + H + 1, W - 2, 1, SHADE(0.1));
  const seat = (x: number, y: number, w: number, h: number) => {
    // shadow under the seat, then tapered walnut legs
    rect(ctx, x + 2, y + h - 10, w - 4, 9, SHADE(0.25));
    for (const lx of [x + 1, x + w - 4]) {
      rect(ctx, lx, y + h - 11, 3, 11, OUT);
      rect(ctx, lx + 1, y + h - 11, 1, 10, WALNUT[1]);
    }
    rect(ctx, x, y - 14, w, h + 4, OUT);
    cushion(ctx, x + 1, y - 13, w - 2, h - 2, CREAM, x + y);
    // seat skirt with piping
    rect(ctx, x + 1, y + h - 15, w - 2, 5, CREAM[2]);
    rect(ctx, x + 1, y + h - 15, w - 2, 1, CREAM[0]);
    rect(ctx, x + 1, y + h - 11, w - 2, 1, CREAM[3]);
  };
  const back = (x: number, y: number, w: number, h: number, showFront: boolean) => {
    const lift = 32;
    rect(ctx, x + 1, y - lift, w - 2, 1, OUT);
    rect(ctx, x, y - lift + 1, w, h + lift - 1, OUT);
    // rounded top
    rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, CREAM[1]);
    rect(ctx, x + 1, y - lift + 1, w - 2, 1, CREAM[0]);
    const fy = y + h - lift, fh = lift - 8;
    if (showFront) {
      rect(ctx, x + 1, fy, w - 2, fh, CREAM[1]);
      rect(ctx, x + 1, fy, 2, fh, CREAM[0]);
      rect(ctx, x + w - 3, fy, 2, fh, CREAM[2]);
      weave(ctx, x + 1, fy, w - 2, fh, CREAM[0], CREAM[2], x * 3 + y, 0.08);
      if (w > 8) {
        for (let yy = fy + 5; yy < fy + fh - 3; yy += 6) {
          rect(ctx, x + Math.floor(w / 2) - 1, yy, 2, 2, CREAM[3]); // buttons
          rect(ctx, x + Math.floor(w / 2) - 1, yy, 1, 1, CREAM[4]);
        }
      }
    } else {
      rect(ctx, x + 1, fy, w - 2, fh, CREAM[2]);
      rect(ctx, x + 3, fy + 3, w - 6, fh - 6, CREAM[3]); // piping on the back
      rect(ctx, x + 4, fy + 4, w - 8, fh - 8, CREAM[2]);
      weave(ctx, x + 4, fy + 4, w - 8, fh - 8, CREAM[1], CREAM[3], x + y, 0.1);
      // holly sprig tied to the back
      const hx = x + Math.floor(w / 2);
      rect(ctx, hx - 4, fy + 2, 3, 2, GREENS[2]);
      rect(ctx, hx + 2, fy + 2, 3, 2, GREENS[1]);
      rect(ctx, hx - 1, fy + 1, 3, 3, RED);
      rect(ctx, hx - 1, fy + 1, 1, 1, RED_L);
    }
    rect(ctx, x + 1, y + h - 8, w - 2, 1, CREAM[3]);
    for (const lx of [x + 1, x + w - 3]) rect(ctx, lx, y + h - 8, 2, 8, WALNUT[2]);
  };
  if (facing === "S") {
    back(X + 2, Y, W - 4, 6, true);
    seat(X, Y + 6, W, H - 6);
  } else if (facing === "N") {
    seat(X, Y, W, H - 6);
    back(X + 2, Y + H - 6, W - 4, 6, false);
  } else if (facing === "E") {
    seat(X, Y, W, H);
    back(X, Y, 6, H, true);
  } else {
    seat(X, Y, W, H);
    back(X + W - 6, Y, 6, H, true);
  }
}

// ---------------------------------------------------------------- kitchen

export function sinkCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  speckleTop(ctx, X + 1, Y - L + 1, W - 2, H - 1, 5);
  rect(ctx, X + 1, Y + H - L - 1, W - 2, 1, "#5a5a64"); // eased edge catching light
  rect(ctx, X + 1, Y + H - L, W - 2, 2, "#1d1d21");
  cabinetFront(ctx, X + 1, Y + H - L + 2, W - 2, L - 3, CHERRY, 22);
  rect(ctx, X + 1, Y + H - 2, W - 2, 1, CHERRY[4]); // toe kick
  // double stainless undermount sink with gooseneck faucet
  const sx = X + 54, sy = Y - L + 7, sw = 42, sh = 20;
  rect(ctx, sx - 1, sy - 1, sw + 2, sh + 2, OUT);
  rect(ctx, sx, sy, sw, sh, STEEL[2]);
  rect(ctx, sx, sy, sw, 1, STEEL[0]);
  for (const bx of [sx + 2, sx + 22]) {
    const bw = 18, bh = sh - 4, by = sy + 2;
    rect(ctx, bx, by, bw, bh, STEEL[4]);
    rect(ctx, bx + 1, by + 1, bw - 2, bh - 2, STEEL[3]);
    rect(ctx, bx + 2, by + 3, bw - 4, bh - 5, STEEL[2]);
    for (let i = 0; i < bh - 6; i += 2) rect(ctx, bx + 3, by + 4 + i, bw - 7, 1, STEEL[1]); // brushed
    rect(ctx, bx + 1, by + 1, bw - 2, 2, STEEL[4]); // back wall in shade
    disc(ctx, bx + bw / 2, by + bh - 6, 2, 1, STEEL[4]);
    rect(ctx, bx + bw / 2, by + bh - 6, 1, 1, "#4a4f55");
    rect(ctx, bx + 3, by + 4, 3, 1, "#ffffff"); // specular glint
    rect(ctx, bx + 3, by + 5, 1, 2, "#ffffff");
  }
  const fx = sx + 20;
  disc(ctx, fx + 1, sy - 2, 3, 2, OUT);
  disc(ctx, fx + 1, sy - 2, 2, 1, STEEL[2]);
  rect(ctx, fx, sy - 12, 3, 11, OUT);
  rect(ctx, fx + 1, sy - 11, 1, 10, STEEL[1]);
  rect(ctx, fx, sy - 13, 8, 3, OUT);
  rect(ctx, fx + 1, sy - 12, 6, 1, STEEL[0]);
  rect(ctx, fx + 6, sy - 11, 3, 6, OUT);
  rect(ctx, fx + 7, sy - 10, 1, 4, STEEL[2]);
  rect(ctx, fx + 4, sy - 6, 3, 2, OUT); // lever
  rect(ctx, fx + 4, sy - 6, 2, 1, STEEL[0]);
  // dish soap
  rect(ctx, sx + sw + 4, sy - 2, 5, 9, OUT);
  rect(ctx, sx + sw + 5, sy - 1, 3, 7, "#5fb36b");
  rect(ctx, sx + sw + 5, sy - 1, 1, 7, "#9fe0a8");
  rect(ctx, sx + sw + 6, sy - 4, 1, 3, STEEL[3]);
  // cutting board with a knife and a gingerbread man
  const bx = X + 10, by = sy;
  rect(ctx, bx - 1, by - 1, 27, 16, OUT);
  rect(ctx, bx, by, 25, 14, OAK[1]);
  grain(ctx, bx + 1, by + 1, 23, 12, OAK, 17);
  rect(ctx, bx, by, 25, 1, OAK[0]);
  rect(ctx, bx, by + 13, 25, 1, OAK[3]);
  rect(ctx, bx + 3, by + 10, 14, 1, STEEL[1]);
  rect(ctx, bx + 3, by + 10, 4, 1, BLACK[2]);
  rect(ctx, bx + 18, by + 2, 4, 3, "#b4703a");
  rect(ctx, bx + 17, by + 5, 6, 2, "#b4703a");
  rect(ctx, bx + 18, by + 7, 4, 3, "#b4703a");
  rect(ctx, bx + 19, by + 3, 1, 1, "#ffffff");
  rect(ctx, bx + 19, by + 6, 2, 1, "#ffffff");
  // poinsettia and a tin of candy canes at the corner
  poinsettia(ctx, X + W - 18, sy + 6);
  rect(ctx, X + W - 38, sy + 2, 8, 11, OUT);
  rect(ctx, X + W - 37, sy + 3, 6, 9, "#c9a74a");
  rect(ctx, X + W - 37, sy + 3, 1, 9, GOLD_L);
  for (let i = 0; i < 3; i++) {
    rect(ctx, X + W - 37 + i * 2, sy - 3, 1, 6, "#ffffff");
    rect(ctx, X + W - 37 + i * 2, sy - 2 + (i & 1), 1, 1, RED);
    rect(ctx, X + W - 37 + i * 2, sy, 1, 1, RED);
  }
}

/** Base cabinets along the east wall with floating warm-wood uppers above. */
export function longCounter(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const L = 16; // base cabinets are ~1 ft tall in the view
  softShadow(ctx, X, Y, W, H);
  rect(ctx, X, Y - L, W, H + L, OUT);
  const ty = Y - L + 1;
  quartz(ctx, X + 1, ty, W - 2, H - 1, 8);
  rect(ctx, X + 1, ty + H - 3, W - 2, 1, WHITE[2]);
  rect(ctx, X + 1, ty + H - 2, W - 2, 1, WHITE[3]);
  cabinetFront(ctx, X + 1, Y + H - L, W - 2, L - 1, DARKWOOD, 15);
  // dark-wood door fronts peeking below the counter's west overhang
  rect(ctx, X + 1, ty + 2, 3, H - 6, DARKWOOD[3]);
  for (let yy = ty + 4; yy < ty + H - 8; yy += 22) {
    rect(ctx, X + 1, yy, 2, 20, DARKWOOD[1]);
    rect(ctx, X + 1, yy, 1, 20, DARKWOOD[0]);
    rect(ctx, X + 2, yy + 2, 1, 4, STEEL[1]);
  }
  rect(ctx, X + 4, ty + 1, 1, H - 2, WHITE[3]);
  // coffee maker
  const cx = X + 6, cy = ty + 18;
  rect(ctx, cx, cy, 12, 17, OUT);
  rect(ctx, cx + 1, cy + 1, 10, 15, BLACK[2]);
  rect(ctx, cx + 1, cy + 1, 10, 4, BLACK[0]);
  rect(ctx, cx + 1, cy + 1, 1, 15, BLACK[1]);
  rect(ctx, cx + 3, cy + 7, 6, 7, "#9cc4d8"); // carafe glass
  rect(ctx, cx + 3, cy + 10, 6, 4, "#4a2814");
  rect(ctx, cx + 4, cy + 8, 1, 2, "#ffffff");
  rect(ctx, cx + 9, cy + 2, 1, 1, "#7dff8a");
  // fruit bowl and a cookie jar
  fruitBowl(ctx, X + 13, ty + 96);
  const jx = X + 7, jy = ty + 140;
  rect(ctx, jx, jy, 11, 13, OUT);
  rect(ctx, jx + 1, jy + 3, 9, 9, "#d6e6ee");
  rect(ctx, jx + 2, jy + 6, 7, 5, "#b4703a");
  rect(ctx, jx + 3, jy + 7, 1, 1, "#5a3214");
  rect(ctx, jx + 6, jy + 9, 1, 1, "#5a3214");
  rect(ctx, jx + 1, jy + 1, 9, 2, RED);
  rect(ctx, jx + 2, jy + 4, 1, 5, "#ffffff");
  // upper cabinets hung on the wall: shallow, floating from ~1.6 ft to the top
  const uw = 12, ux = X + W - uw, uTop = px(s.height), uBot = 26;
  rect(ctx, ux - 4, Y + H - uBot - 2, uw + 4, 3, SHADE(0.18)); // under-cabinet shadow
  rect(ctx, ux - 2, ty, 2, H, "rgba(255,225,150,0.18)"); // under-cabinet lights
  rect(ctx, ux - 1, Y - uTop, uw + 1, H + uTop - uBot, OUT);
  const uy = Y - uTop + 1, uh = H - 1;
  rect(ctx, ux, uy, uw - 1, uh, OAK[2]);
  rect(ctx, ux, uy, 1, uh, OAK[0]);
  for (let yy = uy; yy < uy + uh - 4; yy += 22) {
    rect(ctx, ux, yy, uw - 1, 1, OAK[4]);
    rect(ctx, ux + 1, yy + 1, uw - 3, 20, OAK[1]);
    rect(ctx, ux + 3, yy + 3, uw - 7, 16, OAK[2]);
    rect(ctx, ux + 3, yy + 3, uw - 7, 1, OAK[3]);
    grain(ctx, ux + 3, yy + 4, uw - 7, 15, OAK, yy, true);
    rect(ctx, ux + 1, yy + 1, 1, 20, OAK[0]);
    rect(ctx, ux + 2, yy + 16, 1, 4, STEEL[1]); // pull
    rect(ctx, ux + 2, yy + 16, 1, 1, STEEL[0]);
  }
  // garland swagged along the uppers' top edge
  for (let yy = uy; yy < uy + uh; yy++) {
    const sag = Math.round(Math.sin(((yy - uy) % 44) / 44 * Math.PI) * 3);
    rect(ctx, ux - 2 - sag, yy, 3, 1, (yy * 7) % 5 < 2 ? GREENS[1] : GREENS[2]);
  }
  cabinetFront(ctx, ux, Y + H - uTop, uw - 1, uTop - uBot - 1, OAK, uw);
}

export function island(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  // white top overhangs the base a little
  rect(ctx, X - 1, Y - L - 1, W + 2, H + L + 1, OUT);
  quartz(ctx, X, Y - L, W, H - 1, 3);
  rect(ctx, X, Y + H - L - 2, W, 1, WHITE[2]);
  rect(ctx, X, Y + H - L - 1, W, 1, WHITE[3]);
  // textured dark-wood base
  const by = Y + H - L;
  rect(ctx, X, by, W, L, DARKWOOD[2]);
  rect(ctx, X, by, W, 2, SHADE(0.35)); // overhang shadow
  grain(ctx, X + 1, by + 2, W - 2, L - 3, DARKWOOD, 33, true);
  for (let xx = X + 2; xx < X + W - 1; xx += 14) rect(ctx, xx, by + 2, 1, L - 3, DARKWOOD[4]);
  rect(ctx, X + 4, by + 4, W - 8, 1, OUT);
  rect(ctx, X + 4, by + 4, W - 8, 1, STEEL[2]); // towel bar
  rect(ctx, X + 6, by + 4, 6, 1, STEEL[0]);
  rect(ctx, X + 18, by + 5, 8, 7, "#f7f2e2"); // tea towel
  rect(ctx, X + 18, by + 7, 8, 1, RED);
  rect(ctx, X + 18, by + 9, 8, 1, GREENS[2]);
  rect(ctx, X, Y + H - 1, W, 1, DARKWOOD[4]);
  // bowl of clementines, poinsettia, plate of cookies
  fruitBowl(ctx, X + 17, Y - L + 20);
  poinsettia(ctx, X + 38, Y - L + 52);
  const px_ = X + 16, py = Y - L + 52;
  disc(ctx, px_ + 1, py + 1, 8, 4, SHADE(0.15));
  disc(ctx, px_, py, 8, 4, OUT);
  disc(ctx, px_, py, 7, 3, "#ffffff");
  for (const [dx, dy] of [[-4, -1], [0, -2], [3, 0], [-1, 1]]) {
    disc(ctx, px_ + dx, py + dy, 2, 1, "#c98a4a");
    rect(ctx, px_ + dx, py + dy, 1, 1, dx & 1 ? RED : "#ffffff");
  }
}

/**
 * Fridge and oven tower face north into the kitchen, so from this camera we see
 * their tops; the fronts show only as the door tops along the north edge.
 */
function northTop(ctx: Ctx, s: Solid, top: Ramp) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X, Y - L, W, H + L, OUT);
  rect(ctx, X + 1, Y - L + 1, W - 2, H - 1, top[2]);
  rect(ctx, X + 1, Y - L + 1, W - 2, 3, top[1]); // front (north) edge catching light
  rect(ctx, X + 1, Y - L + 1, W - 2, 1, top[0]);
  rect(ctx, X + 1, Y - L + 4, W - 2, 1, top[3]);
  rect(ctx, X + W - 2, Y - L + 1, 1, H - 1, top[3]);
  rect(ctx, X + 1, Y + H - L, W - 2, L - 1, "#bdb8ae"); // back, mostly hidden by the wall
  rect(ctx, X + 1, Y + H - L, W - 2, 2, "#9e998f");
  return { X, ty: Y - L + 1, W, H };
}

export function fridge(ctx: Ctx, s: Solid) {
  const { X, ty, W, H } = northTop(ctx, s, STEEL);
  // brushed stainless lid
  for (let yy = ty + 6; yy < ty + H - 2; yy += 2) rect(ctx, X + 2, yy, W - 5, 1, STEEL[2]);
  for (let yy = ty + 7; yy < ty + H - 2; yy += 2) rect(ctx, X + 2, yy, W - 5, 1, hash(yy) < 0.5 ? STEEL[3] : "#b2b9bf");
  rect(ctx, X + 3, ty + 7, 10, 1, STEEL[1]);
  rect(ctx, X + 3, ty + 9, 5, 1, STEEL[0]);
  const mid = X + Math.floor(W / 2);
  rect(ctx, mid, ty, 1, 5, STEEL[4]); // French-door seam
  // bar handles sticking out north
  for (const hx of [mid - 5, mid + 4]) {
    rect(ctx, hx - 1, ty - 5, 3, 7, OUT);
    rect(ctx, hx, ty - 4, 1, 5, STEEL[0]);
  }
  rect(ctx, X + 2, ty + H - 8, W - 4, 1, STEEL[4]);
  for (let xx = X + 6; xx < X + W - 6; xx += 3) rect(ctx, xx, ty + H - 7, 2, 4, STEEL[4]); // vent grille
  // a basket of gift-wrap rolls stored on top
  const bx = X + W - 18, by = ty + 10;
  rect(ctx, bx - 1, by - 1, 14, 12, OUT);
  rect(ctx, bx, by, 12, 10, "#b8935a");
  for (let i = 0; i < 12; i += 2) rect(ctx, bx + i, by, 1, 10, "#9a7642");
  const papers = [RED, "#27ae60", GOLD, "#2e5e8c"];
  papers.forEach((c, i) => {
    rect(ctx, bx + 1 + i * 3, by - 6, 3, 10, OUT);
    rect(ctx, bx + 2 + i * 3, by - 5, 1, 8, c);
  });
}

export function ovenTower(ctx: Ctx, s: Solid) {
  const { X, ty, W, H } = northTop(ctx, s, DARKWOOD);
  grain(ctx, X + 2, ty + 5, W - 4, H - 7, DARKWOOD, 77);
  // stainless oven/microwave trim showing at the front edge
  rect(ctx, X + 6, ty - 1, W - 12, 5, OUT);
  rect(ctx, X + 7, ty, W - 14, 3, STEEL[2]);
  rect(ctx, X + 7, ty, W - 14, 1, STEEL[0]);
  rect(ctx, X + 9, ty + 1, 6, 1, "#59d1ff"); // clock
  rect(ctx, X + 9, ty + 1, 1, 1, "#c6f1ff");
  // a little bottle-brush tree on top
  const tx = X + W - 12, tyy = ty + H - 10;
  rect(ctx, tx - 1, tyy + 4, 5, 4, OUT);
  rect(ctx, tx, tyy + 5, 3, 2, RED);
  for (let i = 0; i < 4; i++) rect(ctx, tx + 1 - i, tyy - 6 + i * 2, 1 + i * 2, 2, GREENS[1 + (i & 1)]);
  rect(ctx, tx + 1, tyy - 7, 1, 1, "#ffd23f");
}

/**
 * Switchback stair seen from above: the north flight climbs east to the
 * landing against the east wall, the south flight climbs back west.
 * The west end is open to the hall.
 */
export function stairs(ctx: Ctx, s: Solid, t: number) {
  const { X, Y, W, H } = bounds(s);
  const L = 6;
  const steps = 6, landW = Math.round(W * 0.37);
  const stepW = Math.floor((W - landW) / steps);
  const half = Math.floor(H / 2);
  const ty = Y - L;
  rect(ctx, X, ty, W, H + L, OUT);
  rect(ctx, X + 1, ty + 1, W - 2, H - 1, "#ecebe7");
  // tread brightness rises with height so the climb reads at a glance
  const tread = (k: number) => {
    const v = Math.round(198 + k * 4.2);
    return `rgb(${v},${v - 1},${v - 4})`;
  };
  const flight = (y: number, h: number, up: "E" | "W", first: number) => {
    for (let k = 0; k < steps; k++) {
      const x = up === "E" ? X + 1 + k * stepW : X + 1 + (steps - 1 - k) * stepW;
      const level = first + k;
      rect(ctx, x, y, stepW, h, tread(level));
      // riser shadow on the uphill side, bullnose highlight on the downhill side
      const rx = up === "E" ? x + stepW - 3 : x;
      const nx = up === "E" ? x : x + stepW - 2;
      rect(ctx, rx, y, 3, h, "#a9a397");
      rect(ctx, up === "E" ? rx - 1 : rx + 3, y, 1, h, "#cbc6bb");
      rect(ctx, nx, y, 2, h, "#ffffff");
      // wall-side shading at the flight's outer edge
      rect(ctx, x, y, stepW, 2, "rgba(60,50,40,0.1)");
    }
  };
  flight(ty + 1, half - 2, "E", 0);
  flight(ty + half + 2, H - half - 3, "W", steps + 1);
  // landing against the east wall (highest point of the first flight)
  const lx = X + 1 + steps * stepW;
  rect(ctx, lx, ty + 1, X + W - 1 - lx, H - 2, tread(steps));
  rect(ctx, lx, ty + 1, 2, H - 2, "#ffffff");
  // poinsettia on the landing corner
  poinsettia(ctx, X + W - 12, ty + 10);
  // front lip
  rect(ctx, X + 1, Y + H - L, W - 2, L - 1, "#d8d4cc");
  rect(ctx, X + 1, Y + H - L, W - 2, 1, "#f4f2ee");
  // banister down the middle between the two flights, wrapped in garland
  const ry = ty + half;
  for (let x = X + 4; x < lx; x += 7) {
    rect(ctx, x, ry - 1, 2, 4, OUT); // balusters seen from above
  }
  rect(ctx, X, ry - 2, lx - X + 1, 5, OUT);
  rect(ctx, X + 1, ry - 1, lx - X - 1, 3, WALNUT[1]);
  rect(ctx, X + 1, ry - 1, lx - X - 1, 1, WALNUT[0]);
  for (let k = 1; k < lx - X; k++) {
    const wob = Math.round(Math.sin(k / 3) * 2);
    rect(ctx, X + k, ry + wob, 1, 2, k % 3 ? GREENS[2] : GREENS[1]);
  }
  for (let i = 0, x = X + 5; x < lx - 2; x += 12, i++) light(ctx, x, ry - 1 + (i & 1), i, t);
  rect(ctx, X - 2, ry - 7, 8, 13, OUT); // newel post at the open hall end
  rect(ctx, X - 1, ry - 6, 6, 11, WALNUT[2]);
  rect(ctx, X - 1, ry - 6, 6, 2, WALNUT[0]);
  rect(ctx, X - 1, ry - 6, 1, 11, WALNUT[1]);
  bow2(ctx, X + 2, ry - 9);
  bow2(ctx, lx - 4, ry - 4);
}

// ------------------------------------------------------- office and bath

export function bookshelf(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  softShadow(ctx, X, Y, W, H);
  sbox(ctx, X, Y, W, H, L, OAK, OAK);
  grain(ctx, X + 2, Y - L + 2, W - 4, H - 3, OAK, 21);
  const fy = Y + H - L;
  rect(ctx, X + 1, fy, 2, L - 1, OAK[1]); // side stiles
  rect(ctx, X + W - 3, fy, 2, L - 1, OAK[3]);
  const r = rng(21);
  const books = ["#a8282b", "#2e5e8c", "#2f6b3a", "#d9b25c", "#6b3d7a", "#e8e2d4", "#c0632a", "#1f3a52"];
  const shelfH = 12;
  for (let sh = 0; sh < 2; sh++) {
    const sy = fy + 2 + sh * (shelfH + 2);
    rect(ctx, X + 3, sy, W - 6, shelfH, OAK[4]);
    rect(ctx, X + 3, sy, W - 6, 2, "#5e3c1e");
    let bx = X + 4;
    while (bx < X + W - 6) {
      const bw = 2 + Math.floor(r() * 3), bh = 7 + Math.floor(r() * 5);
      if (r() < 0.07) { bx += 5; continue; }
      if (bx + bw > X + W - 4) break;
      const c = books[Math.floor(r() * books.length)];
      rect(ctx, bx, sy + shelfH - bh, bw, bh, c);
      rect(ctx, bx, sy + shelfH - bh, 1, bh, "rgba(255,255,255,0.25)");
      rect(ctx, bx + bw - 1, sy + shelfH - bh, 1, bh, "rgba(0,0,0,0.25)");
      if (bh > 8) rect(ctx, bx, sy + shelfH - bh + 2, bw, 1, r() < 0.5 ? GOLD : "rgba(0,0,0,0.3)");
      bx += bw;
    }
    rect(ctx, X + 1, sy + shelfH, W - 2, 2, OAK[1]);
    rect(ctx, X + 1, sy + shelfH, W - 2, 1, OAK[0]);
  }
  // lower cabinet doors
  const dy = fy + 2 * (shelfH + 2) + 2;
  const dh = L - (dy - fy) - 2;
  const dw = Math.floor(W / 2) - 4;
  for (const dx of [X + 3, X + Math.floor(W / 2) + 1]) {
    rect(ctx, dx, dy, dw, dh, OAK[1]);
    rect(ctx, dx, dy, dw, 1, OAK[0]);
    rect(ctx, dx + dw - 1, dy, 1, dh, OAK[3]);
  }
  rect(ctx, X + Math.floor(W / 2) - 3, dy + 2, 1, 3, GOLD);
  rect(ctx, X + Math.floor(W / 2) + 2, dy + 2, 1, 3, GOLD);
  // framed photo + small potted tree on top
  const ty = Y - L;
  rect(ctx, X + 8, ty - 6, 12, 12, OUT);
  rect(ctx, X + 9, ty - 5, 10, 10, "#e8d9b0");
  rect(ctx, X + 11, ty - 3, 6, 6, "#8fb3c8");
  rect(ctx, X + 12, ty, 4, 3, "#c98f55"); // a tiny golden doodle
  rect(ctx, X + W - 18, ty + 5, 9, 8, OUT);
  rect(ctx, X + W - 17, ty + 6, 7, 6, RED);
  for (let i = 0; i < 4; i++) rect(ctx, X + W - 14 - i, ty - 4 + i * 2, 1 + i * 2, 2, GREENS[1 + (i & 1)]);
  rect(ctx, X + W - 14, ty - 5, 1, 1, "#ffd23f");
}

export function desk(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  rect(ctx, X + 3, Y + H - 1, W, 3, SHADE(0.2));
  // slim tapered legs with brass feet
  for (const lx of [X + 2, X + W - 6]) {
    rect(ctx, lx - 1, Y + H - L, 5, L + 1, OUT);
    rect(ctx, lx, Y + H - L, 3, L - 2, WALNUT[2]);
    rect(ctx, lx, Y + H - L, 1, L - 2, WALNUT[0]);
    rect(ctx, lx, Y + H - 2, 3, 2, "#c9a74a");
    rect(ctx, lx, Y + H - 2, 1, 1, GOLD_L);
  }
  rect(ctx, X, Y - L, W, H + 3, OUT);
  const ty = Y - L + 1;
  rect(ctx, X + 1, ty, W - 2, H - 1, DARKWOOD[1]);
  grain(ctx, X + 2, ty + 1, W - 4, H - 3, DARKWOOD, 31, true);
  rect(ctx, X + 1, ty, W - 2, 1, DARKWOOD[0]);
  rect(ctx, X + 1, Y + H - L, W - 2, 3, DARKWOOD[3]); // drawer apron
  rect(ctx, X + 1, Y + H - L, W - 2, 1, DARKWOOD[0]);
  rect(ctx, X + Math.floor(W / 2) - 2, Y + H - L + 1, 4, 1, GOLD);
  // monitor facing the chair (to the right)
  rect(ctx, X + 6, ty + 28, 6, 8, OUT); // stand
  rect(ctx, X + 7, ty + 29, 4, 6, BLACK[1]);
  rect(ctx, X + 8, ty + 14, 7, 36, OUT);
  rect(ctx, X + 9, ty + 15, 3, 34, BLACK[2]);
  rect(ctx, X + 12, ty + 15, 2, 34, "#3f6fa0");
  rect(ctx, X + 13, ty + 16, 1, 32, "#7fc4f0");
  rect(ctx, X + 13, ty + 18, 1, 4, "#ffffff");
  // keyboard, mouse, mug of cocoa, notepad
  rect(ctx, X + 19, ty + 18, 7, 24, OUT);
  rect(ctx, X + 20, ty + 19, 5, 22, BLACK[1]);
  for (let yy = ty + 20; yy < ty + 40; yy += 2) {
    rect(ctx, X + 21, yy, 1, 1, BLACK[0]);
    rect(ctx, X + 23, yy, 1, 1, BLACK[0]);
  }
  rect(ctx, X + 22, ty + 46, 4, 6, OUT);
  rect(ctx, X + 23, ty + 47, 2, 4, BLACK[0]);
  rect(ctx, X + 23, ty + 47, 1, 1, "#9a9aa4");
  disc(ctx, X + 26, ty + 7, 4, 3, OUT);
  disc(ctx, X + 26, ty + 7, 3, 2, "#ffffff");
  disc(ctx, X + 26, ty + 7, 2, 1, "#6a3b1e");
  rect(ctx, X + 25, ty + 6, 1, 1, "#ffffff"); // marshmallow
  rect(ctx, X + 30, ty + 6, 2, 3, OUT);
  rect(ctx, X + 7, ty + 54, 14, 10, OUT);
  rect(ctx, X + 8, ty + 55, 12, 8, "#f4f0e2");
  rect(ctx, X + 8, ty + 55, 12, 1, "#e6b84c");
  rect(ctx, X + 10, ty + 57, 8, 1, "#9aa");
  rect(ctx, X + 9, ty + 59, 7, 1, "#9aa");
  rect(ctx, X + 9, ty + 61, 5, 1, "#9aa");
  rect(ctx, X + 18, ty + 56, 1, 7, "#2e5e8c"); // pen
  // little brass lamp
  rect(ctx, X + 6, ty + 2, 2, 4, "#c9a74a");
  rect(ctx, X + 3, ty - 10, 9, 9, OUT);
  rect(ctx, X + 4, ty - 9, 7, 7, "#fff0c4");
  rect(ctx, X + 4, ty - 9, 7, 1, "#fffbe8");
  rect(ctx, X + 9, ty - 8, 2, 6, "#efd9a0");
  disc(ctx, X + 8, ty + 2, 10, 5, "rgba(255,230,150,0.1)");
}

export function officeChair(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  // star base with wheels
  blob(ctx, cx + 2, Y + H - 3, 11, 3);
  rect(ctx, cx - 10, Y + H - 6, 21, 3, OUT);
  rect(ctx, cx - 9, Y + H - 5, 19, 1, BLACK[2]);
  rect(ctx, cx - 1, Y + H - 10, 3, 8, OUT);
  rect(ctx, cx, Y + H - 9, 1, 6, BLACK[1]);
  for (const dx of [-10, -1, 8]) {
    rect(ctx, cx + dx, Y + H - 3, 4, 3, OUT);
    rect(ctx, cx + dx + 1, Y + H - 3, 2, 2, BLACK[2]);
  }
  rect(ctx, cx - 1, Y + H - 16, 3, 7, OUT); // gas lift
  rect(ctx, cx, Y + H - 15, 1, 6, STEEL[2]);
  rect(ctx, cx, Y + H - 15, 1, 2, STEEL[0]);
  // seat (faces the desk to the left)
  sbox(ctx, X, Y + 2, W - 4, H - 8, 14, BLACK, BLACK);
  weave(ctx, X + 2, Y - 11, W - 8, H - 10, BLACK[0], BLACK[3], 81, 0.1);
  // armrests
  for (const ay of [Y - 12, Y + H - 22]) {
    rect(ctx, X + 1, ay, W - 6, 3, OUT);
    rect(ctx, X + 2, ay + 1, W - 8, 1, BLACK[0]);
  }
  // mesh back on the right
  sbox(ctx, X + W - 8, Y, 6, H - 4, 34, BLACK, BLACK);
  for (let yy = Y - 31; yy < Y + H - 38; yy += 2) {
    rect(ctx, X + W - 7, yy, 4, 1, BLACK[3]);
    rect(ctx, X + W - 6 + ((yy >> 1) & 1), yy, 1, 1, BLACK[0]);
  }
  rect(ctx, X + W - 7, Y - 33, 4, 1, "#77777f");
}

export function vanity(ctx: Ctx, s: Solid) {
  const { X, Y, W, H, L } = bounds(s);
  // mirror on the wall above, with a sprig of holly
  const my = Y - L - 32;
  rect(ctx, X + 7, my, W - 14, 26, OUT);
  rect(ctx, X + 8, my + 1, W - 16, 24, "#b9c9d2");
  rect(ctx, X + 8, my + 1, W - 16, 24, "#c9d6de");
  for (let i = 0; i < 10; i++) rect(ctx, X + 10 + i, my + 3 + i, 3, 1, "#eef4f7"); // glare
  rect(ctx, X + 20, my + 3, 2, 1, "#eef4f7");
  rect(ctx, X + 8, my + 21, W - 16, 4, "#a9bac4");
  rect(ctx, X + 7, my - 1, W - 14, 1, OUT);
  rect(ctx, X + W - 14, my - 2, 4, 3, GREENS[2]);
  rect(ctx, X + W - 12, my - 1, 2, 2, RED);
  softShadow(ctx, X, Y, W, H);
  sbox(ctx, X, Y, W, H, L, WHITE, OAK);
  quartz(ctx, X + 1, Y - L + 1, W - 2, H - 2, 44);
  cabinetFront(ctx, X + 1, Y + H - L + 1, W - 2, L - 2, OAK, Math.floor(W / 2), STEEL);
  // oval basin with chrome faucet
  const bx = X + Math.floor(W / 2), by = Y - L + 13;
  disc(ctx, bx, by, 9, 5, OUT);
  disc(ctx, bx, by, 8, 4, "#e6ecef");
  disc(ctx, bx, by + 1, 6, 2, "#c9d3d8");
  rect(ctx, bx, by + 1, 1, 1, STEEL[4]);
  rect(ctx, bx - 5, by - 2, 3, 1, "#ffffff");
  rect(ctx, bx - 1, Y - L + 1, 3, 7, OUT);
  rect(ctx, bx, Y - L + 2, 1, 5, STEEL[0]);
  rect(ctx, bx - 3, Y - L + 2, 2, 2, STEEL[2]);
  rect(ctx, bx + 2, Y - L + 2, 2, 2, STEEL[2]);
  // soap pump
  rect(ctx, X + 3, Y - L + 6, 5, 8, OUT);
  rect(ctx, X + 4, Y - L + 7, 3, 6, "#8fb3c8");
  rect(ctx, X + 4, Y - L + 7, 1, 6, "#c6e0ee");
  rect(ctx, X + 5, Y - L + 4, 1, 3, STEEL[3]);
  // hand towel with a holly print hanging off the side
  rect(ctx, X + W - 1, Y - L + 3, 6, 18, OUT);
  rect(ctx, X + W, Y - L + 4, 4, 16, "#a8282b");
  rect(ctx, X + W, Y - L + 4, 1, 16, RED_L);
  rect(ctx, X + W + 1, Y - L + 8, 2, 1, GREENS[1]);
  rect(ctx, X + W + 1, Y - L + 14, 2, 1, GREENS[1]);
  rect(ctx, X + W, Y - L + 17, 4, 1, "#f7f2e2");
}

export function toilet(ctx: Ctx, s: Solid) {
  const { X, Y, W, H } = bounds(s);
  const cx = X + Math.floor(W / 2);
  blob(ctx, cx + 2, Y + H - 6, 11, 3);
  // bowl + seat seen from above
  shadedCyl(ctx, cx, Y + 2, 8, 7, 6, WHITE, WHITE[1]);
  disc(ctx, cx, Y + 2, 7, 6, WHITE[2]); // seat ring
  disc(ctx, cx, Y + 2, 6, 5, WHITE[0]);
  disc(ctx, cx, Y + 3, 4, 3, WHITE[3]);
  disc(ctx, cx, Y + 3, 3, 2, "#b8d6e6");
  rect(ctx, cx - 1, Y + 3, 2, 1, "#e0f0f8");
  rect(ctx, cx - 5, Y - 1, 2, 1, "#ffffff");
  // tank against the back wall
  sbox(ctx, X + 2, Y + H - 10, W - 4, 8, 10, WHITE, WHITE);
  rect(ctx, X + 5, Y + H - 21, 4, 2, OUT); // flush lever
  rect(ctx, X + 5, Y + H - 21, 3, 1, STEEL[0]);
  // a spare roll on the tank
  rect(ctx, X + W - 10, Y + H - 19, 6, 5, OUT);
  rect(ctx, X + W - 9, Y + H - 18, 4, 3, "#ffffff");
  rect(ctx, X + W - 8, Y + H - 17, 1, 1, WHITE[3]);
}
