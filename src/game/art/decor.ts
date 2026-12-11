// Christmas decor: tree, presents, garland, wreath, stockings, plus the
// overlay layer (soft light glows and snow falling outside).
import { HOUSE_DEPTH, HOUSE_WIDTH, solids, type Solid } from "../houseMap";
import { OUT, disc, dither, hash, mix, odisc, px, ramp, rect, type Ctx } from "./draw";

const BULBS = ["#ff4d4d", "#ffd23f", "#4dd2ff", "#7dff6b", "#ff8af2"];
const BULB_DIM = ["#7a2a2a", "#7a6420", "#22607a", "#3a7a30", "#7a3f72"];

const twinkle = (i: number, t: number) => Math.sin(t / 300 + i * 2.3) > -0.3;

/** A 2x2 string-light bulb with a hot-white highlight when lit. */
export function bulb(ctx: Ctx, x: number, y: number, i: number, t: number) {
  const k = i % BULBS.length;
  if (!twinkle(i, t)) { rect(ctx, x, y, 2, 2, BULB_DIM[k]); return; }
  rect(ctx, x, y, 2, 2, BULBS[k]);
  rect(ctx, x, y, 1, 1, "#ffffff");
  if (Math.sin(t / 300 + i * 2.3) > 0.7) {
    ctx.fillStyle = "rgba(255,240,200,0.35)";
    ctx.fillRect(x - 1, y, 1, 2); ctx.fillRect(x + 2, y, 1, 2); ctx.fillRect(x, y - 1, 2, 1); ctx.fillRect(x, y + 2, 2, 1);
  }
}

/** Garland with drooping swags and lights, hung from y along a wall face. */
export function garlandSwag(ctx: Ctx, x: number, y: number, w: number, t: number) {
  const span = 32;
  const sagAt = (i: number) => Math.round(Math.sin(((i % span) / span) * Math.PI) * 6);
  for (let i = 0; i < w; i++) {
    const yy = y + sagAt(i);
    rect(ctx, x + i, yy - 1, 1, 1, OUT);
    rect(ctx, x + i, yy, 1, 4, "#2f6b3a");
    rect(ctx, x + i, yy + 4, 1, 1, OUT);
    // fir tufts: alternating light/dark needles poking out
    const h = hash(i + x);
    if (h < 0.35) rect(ctx, x + i, yy, 1, 1, "#4a9a58");
    else if (h < 0.6) rect(ctx, x + i, yy + 3, 1, 1, "#1f4f2e");
    if (i % 3 === 0) rect(ctx, x + i, yy + 1, 1, 1, "#3f8a4a");
    if (i % 5 === 1) rect(ctx, x + i, yy + 5, 1, 1, "#24553a");
    if (i % 8 === 4) bulb(ctx, x + i, yy + 2, i, t);
    if (i % 16 === 10) { rect(ctx, x + i, yy + 1, 2, 2, "#c43c3c"); rect(ctx, x + i, yy + 1, 1, 1, "#ff8a7a"); } // berries
  }
  for (let i = 0; i <= w; i += span) bow(ctx, x + i, y);
}

export function bow(ctx: Ctx, x: number, y: number) {
  // loops
  rect(ctx, x - 6, y - 3, 5, 6, OUT); rect(ctx, x + 2, y - 3, 5, 6, OUT);
  rect(ctx, x - 5, y - 2, 4, 4, "#c0392b"); rect(ctx, x + 2, y - 2, 4, 4, "#c0392b");
  rect(ctx, x - 5, y - 2, 2, 1, "#e8604f"); rect(ctx, x + 2, y - 2, 2, 1, "#e8604f");
  rect(ctx, x - 3, y, 2, 1, "#8e1f1f"); rect(ctx, x + 2, y, 2, 1, "#8e1f1f");
  // knot
  rect(ctx, x - 1, y - 2, 3, 4, OUT); rect(ctx, x, y - 1, 1, 2, "#a52a2a");
  // tails
  rect(ctx, x - 3, y + 2, 3, 5, OUT); rect(ctx, x + 1, y + 2, 3, 5, OUT);
  rect(ctx, x - 2, y + 2, 1, 4, "#c0392b"); rect(ctx, x + 2, y + 2, 1, 4, "#c0392b");
  rect(ctx, x - 3, y + 6, 1, 1, "#8e1f1f"); rect(ctx, x + 3, y + 6, 1, 1, "#8e1f1f");
}

export function wreath(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx, cy, 8, 8, OUT);
  disc(ctx, cx, cy, 7, 7, "#2a6136");
  // ring of fir with light upper-left, darker lower-right
  for (let a = 0; a < 40; a++) {
    const th = (a / 40) * Math.PI * 2, rr = 4.5 + (a % 3) * 0.8;
    const fx = Math.round(cx + Math.cos(th) * rr), fy = Math.round(cy + Math.sin(th) * rr);
    rect(ctx, fx, fy, 1, 1, Math.cos(th - 3.9) > 0.2 ? "#4a9a58" : Math.cos(th - 0.8) > 0.4 ? "#1f4f2e" : "#3f8a4a");
  }
  disc(ctx, cx, cy, 3, 3, OUT);
  disc(ctx, cx, cy, 2, 2, "#7f1b1f"); // the door shows through
  // berries and a pinecone
  for (const [bx, by, c] of [[-5, -3, "#e74c3c"], [4, -4, "#e74c3c"], [5, 2, "#ffd23f"], [-4, 4, "#e74c3c"], [-1, -6, "#e74c3c"]] as const) {
    rect(ctx, cx + bx, cy + by, 2, 2, c);
    rect(ctx, cx + bx, cy + by, 1, 1, "#ffffff");
  }
  rect(ctx, cx + 2, cy + 5, 2, 2, "#6b4226");
  bow(ctx, cx, cy + 7);
}

export function stocking(ctx: Ctx, x: number, y: number, body: string) {
  const dark = mix(body, "#2a1c2c", 0.35), light = mix(body, "#fff6e0", 0.25);
  rect(ctx, x - 1, y - 1, 10, 18, OUT);
  rect(ctx, x - 1, y + 11, 15, 8, OUT);
  rect(ctx, x, y + 4, 8, 13, body);
  rect(ctx, x, y + 12, 13, 6, body);
  rect(ctx, x + 1, y + 4, 1, 12, light);
  rect(ctx, x + 1, y + 17, 11, 1, dark);
  rect(ctx, x + 11, y + 12, 2, 6, dark);
  rect(ctx, x + 9, y + 12, 4, 6, "#f7f7f2"); // toe
  rect(ctx, x + 9, y + 17, 4, 1, "#d8d6cc");
  rect(ctx, x, y + 14, 4, 4, "#f7f7f2"); // heel
  // knit stripes
  for (let yy = y + 6; yy < y + 12; yy += 3) rect(ctx, x, yy, 8, 1, dark);
  rect(ctx, x - 1, y, 10, 4, "#f7f7f2"); // fluffy cuff
  dither(ctx, x - 1, y + 2, 10, 2, "#dcdad0");
  rect(ctx, x + 3, y - 2, 2, 2, OUT); // hanging loop
}

function present(ctx: Ctx, x: number, y: number, w: number, h: number, lift: number, paper: string, ribbon: string) {
  const [deep, dark, , light, hi] = ramp(paper);
  rect(ctx, x, y - lift, w, h + lift, OUT);
  rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, light);
  rect(ctx, x + 1, y - lift + 1, w - 2, 1, hi);
  rect(ctx, x + 1, y + h - lift, w - 2, lift - 1, paper);
  rect(ctx, x + 1, y + h - lift, w - 2, 1, dark);
  rect(ctx, x + w - 3, y + h - lift + 1, 2, lift - 2, dark);
  // wrapping paper pattern: polka dots
  for (let yy = y - lift + 3; yy < y + h - 2; yy += 4) {
    for (let xx = x + 3 + ((yy >> 2) & 1) * 2; xx < x + w - 2; xx += 4) rect(ctx, xx, yy, 1, 1, yy < y + h - lift ? paper : deep);
  }
  const mx = x + Math.floor(w / 2);
  const [, rDark, , rLight] = ramp(ribbon);
  rect(ctx, mx - 1, y - lift + 1, 2, h + lift - 1, ribbon);
  rect(ctx, mx, y - lift + 1, 1, h - 1, rLight);
  rect(ctx, x + 1, y - lift + Math.floor(h / 2), w - 2, 2, ribbon);
  rect(ctx, x + 1, y - lift + Math.floor(h / 2) + 1, w - 2, 1, rDark);
  // bow loops on top
  rect(ctx, mx - 4, y - lift - 2, 3, 3, OUT); rect(ctx, mx + 1, y - lift - 2, 3, 3, OUT);
  rect(ctx, mx - 3, y - lift - 1, 2, 2, ribbon); rect(ctx, mx + 1, y - lift - 1, 2, 2, ribbon);
  rect(ctx, mx - 3, y - lift - 1, 1, 1, rLight);
}

/** The Christmas tree in the living-room corner, with presents underneath. */
export function drawTree(ctx: Ctx, s: Solid, t: number) {
  const X = px(s.x), Y = px(s.y), W = px(s.x + s.w) - X, H = px(s.y + s.h) - Y;
  const cx = X + Math.floor(W / 2), by = Y + H - 8;
  // shadow + red tree skirt with white trim
  disc(ctx, cx + 4, by + 2, 26, 8, "rgba(40,20,10,0.25)");
  odisc(ctx, cx, by, 22, 8, "#a8282b");
  disc(ctx, cx, by - 1, 19, 6, "#c43c3c");
  disc(ctx, cx - 5, by - 3, 9, 2, "#d65252");
  for (let a = 0; a < 28; a++) {
    const th = (a / 28) * Math.PI * 2;
    rect(ctx, Math.round(cx + Math.cos(th) * 21), Math.round(by + Math.sin(th) * 7), 2, 1, "#f2f2ec");
  }
  // trunk
  rect(ctx, cx - 3, by - 12, 7, 12, OUT);
  rect(ctx, cx - 2, by - 12, 5, 12, "#5a3a22");
  rect(ctx, cx - 2, by - 12, 2, 12, "#74502f");
  // tiers, row by row (each tier flares out wider than the one above)
  const height = px(s.height) + 12;
  const top = by - height;
  const tiers = [
    { start: 0, len: 28, w0: 1, w1: 12 },
    { start: 18, len: 32, w0: 6, w1: 18 },
    { start: 40, len: 36, w0: 10, w1: 24 },
    { start: 66, len: 36, w0: 14, w1: 28 },
  ];
  const G = ["#163d24", "#1f4f2e", "#2a6b3c", "#3b8a4c", "#57a865"];
  const halfAt = (tier: (typeof tiers)[number], i: number) =>
    Math.round(tier.w0 + (tier.w1 - tier.w0) * (i / (tier.len - 1)));
  for (const tier of tiers) {
    for (let i = 0; i < tier.len; i++) {
      const y = top + tier.start + i;
      if (y > by - 10) break;
      // ragged silhouette: boughs poke out a pixel or two
      const half = halfAt(tier, i) + (hash(y * 1.3) < 0.3 ? 1 : 0);
      rect(ctx, cx - half - 1, y, half * 2 + 3, 1, OUT);
      rect(ctx, cx - half, y, half * 2 + 1, 1, G[2]);
      rect(ctx, cx - half, y, Math.ceil(half * 0.55), 1, G[3]);
      rect(ctx, cx - half + 1, y, Math.ceil(half * 0.2), 1, G[4]);
      rect(ctx, cx + Math.ceil(half * 0.35), y, Math.floor(half * 0.65) + 1, 1, G[1]);
      rect(ctx, cx + Math.ceil(half * 0.8), y, Math.floor(half * 0.2) + 1, 1, G[0]);
      // needle texture: short diagonal strokes
      for (let k = -half + 1; k < half; k += 3) {
        const v = hash(k * 7.1 + y * 3.3);
        if (v < 0.3) rect(ctx, cx + k, y, 1, 1, k < 0 ? G[4] : G[2]);
        else if (v < 0.5) rect(ctx, cx + k, y, 1, 1, G[0]);
      }
    }
    // drooping bough tips along the bottom of the tier, lit tip then dark shadow below
    const yb = top + tier.start + tier.len - 1;
    if (yb > by - 10) continue;
    for (let k = -tier.w1; k <= tier.w1; k += 4) {
      rect(ctx, cx + k, yb + 1, 3, 1, OUT);
      rect(ctx, cx + k + 1, yb + 2, 1, 1, OUT);
      rect(ctx, cx + k, yb, 3, 1, k < 0 ? G[3] : G[1]);
      rect(ctx, cx + k + 1, yb + 1, 1, 1, G[1]);
    }
    // shadow cast by this tier onto the one below
    for (let k = -tier.w1 + 2; k < tier.w1 - 1; k += 2) rect(ctx, cx + k, yb + 3, 1, 1, G[0]);
  }
  // gold bead garland swoops, front loops only
  for (let g = 0; g < 4; g++) {
    const y0 = top + 22 + g * 22, half = 8 + g * 6;
    for (let k = -half; k <= half; k++) {
      const yy = y0 + Math.round((k + half) * 0.35) + Math.round(Math.sin(((k + half) / (half * 2)) * Math.PI) * 3);
      if (Math.abs(k) < half - 1 && (k & 1) === 0) {
        rect(ctx, cx + k, yy, 1, 1, (k & 3) === 0 ? "#fff1a8" : "#e5b93e");
      }
    }
  }
  // ornaments (glass balls with a shine) and twinkling lights
  for (let i = 0; i < 90; i++) {
    const fy = Math.floor(14 + hash(i * 1.7) * (height - 26));
    let tier = tiers[0];
    for (const tr of tiers) if (tr.start <= fy) tier = tr;
    const rel = Math.min(tier.len - 1, fy - tier.start);
    const half = halfAt(tier, rel) - 2;
    if (half < 2) continue;
    const fx = Math.round((hash(i * 3.1) * 2 - 1) * half);
    if (i % 3 === 0) {
      const c = ["#d63031", "#f1c40f", "#e5e5e5", "#2e86de", "#9b59b6"][i % 5];
      const [deep, dark, , , hi] = ramp(c);
      rect(ctx, cx + fx, top + fy - 1, 1, 1, "#c9a74a"); // cap
      rect(ctx, cx + fx - 1, top + fy, 4, 3, OUT);
      rect(ctx, cx + fx - 2, top + fy + 1, 6, 2, OUT);
      rect(ctx, cx + fx - 1, top + fy + 1, 4, 2, c);
      rect(ctx, cx + fx, top + fy, 2, 1, c);
      rect(ctx, cx + fx + 1, top + fy + 2, 2, 1, dark);
      rect(ctx, cx + fx + 2, top + fy + 2, 1, 1, deep);
      rect(ctx, cx + fx - 1, top + fy + 1, 1, 1, hi);
    } else bulb(ctx, cx + fx, top + fy, i, t);
  }
  // candy canes
  for (const [ox, oy] of [[-10, 54], [12, 76], [-18, 92]]) {
    const hx = cx + ox, hy = top + oy;
    rect(ctx, hx, hy, 1, 6, "#f7f7f2"); rect(ctx, hx + 1, hy - 1, 2, 1, "#f7f7f2"); rect(ctx, hx + 3, hy, 1, 2, "#f7f7f2");
    rect(ctx, hx, hy + 1, 1, 1, "#d63031"); rect(ctx, hx, hy + 4, 1, 1, "#d63031"); rect(ctx, hx + 2, hy - 1, 1, 1, "#d63031");
  }
  // star with a pulsing halo
  const sy = top - 5;
  const pulse = Math.sin(t / 400);
  ctx.fillStyle = `rgba(255,236,150,${(0.25 + pulse * 0.1).toFixed(2)})`;
  ctx.fillRect(cx - 6, sy - 6, 13, 13);
  ctx.fillRect(cx - 8, sy - 2, 17, 5);
  ctx.fillRect(cx - 2, sy - 8, 5, 17);
  const glow = pulse > 0 ? "#fff3a0" : "#ffd23f";
  rect(ctx, cx - 1, sy - 7, 3, 15, OUT);
  rect(ctx, cx - 7, sy - 1, 15, 3, OUT);
  rect(ctx, cx - 3, sy - 3, 7, 7, OUT);
  rect(ctx, cx, sy - 6, 1, 13, glow);
  rect(ctx, cx - 6, sy, 13, 1, glow);
  rect(ctx, cx - 2, sy - 2, 5, 5, "#f1c40f");
  rect(ctx, cx - 1, sy - 1, 3, 3, glow);
  rect(ctx, cx, sy, 1, 1, "#ffffff");
  rect(ctx, cx - 1, sy - 2, 1, 1, "#ffffff");
  // presents
  present(ctx, cx - 25, by - 6, 16, 10, 10, "#c0392b", "#f1c40f");
  present(ctx, cx + 8, by - 4, 14, 10, 8, "#2e86de", "#ffffff");
  present(ctx, cx - 10, by + 2, 12, 8, 8, "#27ae60", "#d63031");
  present(ctx, cx + 18, by + 4, 10, 6, 6, "#f1c40f", "#c0392b");
  present(ctx, cx - 6, by - 12, 10, 6, 6, "#ecf0f1", "#c0392b");
}

// ---------------------------------------------------------------- overlay

type Glow = { x: number; y: number; r: number; color: string; flicker?: number };

let glows: Glow[] | null = null;

function findGlows(): Glow[] {
  const out: Glow[] = [];
  for (const s of solids) {
    const cx = px(s.x + s.w / 2), cy = px(s.y + s.h / 2);
    if (s.art === "fireplace") out.push({ x: px(s.x + s.w) - 6, y: cy - 8, r: 92, color: "255,150,60", flicker: 1 });
    if (s.art === "tree") out.push({ x: cx, y: cy - 50, r: 84, color: "255,220,140" });
    if (s.art === "table") {
      out.push({ x: cx - 24, y: cy - 20, r: 36, color: "255,190,100", flicker: 0.5 });
      out.push({ x: cx + 24, y: cy - 20, r: 36, color: "255,190,100", flicker: 0.5 });
    }
    if (s.art === "desk") out.push({ x: cx - 8, y: cy - 44, r: 44, color: "255,230,170" });
  }
  // lamp post in the front yard
  out.push({ x: px(33.8), y: px(39.6) - 53, r: 64, color: "255,225,150" });
  return out;
}

const insideHouse = (x: number, y: number) =>
  (x > 0 && x < px(HOUSE_WIDTH) && y > -px(2.5) && y < px(24.5)) ||
  (x > px(31) && x < px(HOUSE_WIDTH) && y > px(24) && y < px(35)) ||
  (x > 0 && x < px(31.5) && y > px(24) && y < px(HOUSE_DEPTH));

export function drawOverlay(ctx: Ctx, t: number) {
  if (!glows) glows = findGlows();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const g of glows) {
    const f = g.flicker ? 1 + Math.sin(t / 90) * 0.05 * g.flicker + Math.sin(t / 37) * 0.04 * g.flicker : 1;
    const r = g.r * f;
    const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
    grad.addColorStop(0, `rgba(${g.color},0.22)`);
    grad.addColorStop(0.5, `rgba(${g.color},0.08)`);
    grad.addColorStop(1, `rgba(${g.color},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2);
  }
  ctx.restore();

  // snow falling over the yard: three depths, bigger flakes fall faster and sway more
  const x0 = -px(18), y0 = -px(18), w = px(HOUSE_WIDTH + 36), h = px(HOUSE_DEPTH + 36);
  for (let i = 0; i < 2200; i++) {
    const depth = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
    const speed = (0.012 + hash(i) * 0.02) * (1 + depth * 0.6);
    const sway = Math.sin(t / (900 + depth * 300) + i) * (3 + depth * 3);
    const x = Math.floor(x0 + ((hash(i * 2.7) * w + sway + w) % w));
    const y = Math.floor(y0 + ((hash(i * 5.3) * h + t * speed) % h));
    if (insideHouse(x, y)) continue;
    if (depth === 0) { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(x, y, 1, 1); }
    else if (depth === 1) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 2, 2); }
    else {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(x - 1, y, 4, 2); ctx.fillRect(x, y - 1, 2, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, 2, 2);
    }
  }
}
