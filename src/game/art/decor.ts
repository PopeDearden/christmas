// Christmas decor: tree, presents, garland, wreath, stockings, plus the
// overlay layer (soft light glows and snow falling outside).
import { HOUSE_DEPTH, HOUSE_WIDTH, solids, type Solid } from "../houseMap";
import { OUT, disc, hash, odisc, px, rect, type Ctx } from "./draw";

const BULBS = ["#ff4d4d", "#ffd23f", "#4dd2ff", "#7dff6b", "#ff8af2"];

const twinkle = (i: number, t: number) => Math.sin(t / 300 + i * 2.3) > -0.3;

export function bulb(ctx: Ctx, x: number, y: number, i: number, t: number) {
  const on = twinkle(i, t);
  rect(ctx, x, y, 1, 1, on ? BULBS[i % BULBS.length] : "#5a4a3a");
  if (on && Math.sin(t / 300 + i * 2.3) > 0.7) rect(ctx, x, y - 1, 1, 1, "#ffffff");
}

/** Garland with drooping swags and lights, hung from y along a wall face. */
export function garlandSwag(ctx: Ctx, x: number, y: number, w: number, t: number) {
  const span = 16;
  for (let i = 0; i < w; i++) {
    const p = (i % span) / span;
    const sag = Math.round(Math.sin(p * Math.PI) * 3);
    rect(ctx, x + i, y + sag, 1, 2, i % 3 ? "#2f6b3a" : "#3f8a4a");
    if (i % 4 === 2) rect(ctx, x + i, y + sag + 2, 1, 1, "#24553a");
    if (i % 6 === 3) bulb(ctx, x + i, y + sag + 2, i, t);
  }
  for (let i = 0; i <= w; i += span) bow(ctx, x + i, y);
}

export function bow(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 2, y - 1, 2, 2, "#c0392b");
  rect(ctx, x + 1, y - 1, 2, 2, "#c0392b");
  rect(ctx, x, y, 1, 1, "#8e1f1f");
  rect(ctx, x - 1, y + 1, 1, 2, "#c0392b");
  rect(ctx, x + 1, y + 1, 1, 2, "#c0392b");
}

export function wreath(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx, cy, 4, 4, OUT);
  disc(ctx, cx, cy, 3, 3, "#2f6b3a");
  disc(ctx, cx, cy, 1, 1, "#9b2226");
  rect(ctx, cx - 2, cy - 2, 1, 1, "#3f8a4a");
  rect(ctx, cx + 2, cy - 1, 1, 1, "#e74c3c");
  rect(ctx, cx - 2, cy + 1, 1, 1, "#e74c3c");
  rect(ctx, cx + 1, cy + 2, 1, 1, "#ffd23f");
  bow(ctx, cx, cy + 3);
}

export function stocking(ctx: Ctx, x: number, y: number, body: string) {
  rect(ctx, x - 1, y - 1, 6, 10, OUT);
  rect(ctx, x - 1, y + 6, 8, 4, OUT);
  rect(ctx, x, y + 2, 4, 6, body);
  rect(ctx, x, y + 6, 6, 3, body);
  rect(ctx, x, y, 4, 2, "#f7f7f2"); // cuff
  rect(ctx, x + 1, y + 4, 1, 1, "#f7f7f2");
}

function present(ctx: Ctx, x: number, y: number, w: number, h: number, lift: number, paper: string, ribbon: string) {
  rect(ctx, x, y - lift, w, h + lift, OUT);
  rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, paper);
  rect(ctx, x + 1, y + h - lift, w - 2, lift - 1, paper);
  rect(ctx, x + 1, y + h - lift, w - 2, 1, "rgba(0,0,0,0.2)");
  rect(ctx, x + 1, y + h - lift + 1, w - 2, lift - 2, "rgba(0,0,0,0.12)");
  const mx = x + Math.floor(w / 2);
  rect(ctx, mx, y - lift + 1, 1, h + lift - 1, ribbon);
  rect(ctx, x + 1, y - lift + Math.floor(h / 2), w - 2, 1, ribbon);
  rect(ctx, mx - 1, y - lift - 1, 1, 2, ribbon);
  rect(ctx, mx + 1, y - lift - 1, 1, 2, ribbon);
}

/** The Christmas tree in the living-room corner, with presents underneath. */
export function drawTree(ctx: Ctx, s: Solid, t: number) {
  const X = px(s.x), Y = px(s.y), W = px(s.x + s.w) - X, H = px(s.y + s.h) - Y;
  const cx = X + Math.floor(W / 2), by = Y + H - 4;
  // shadow + red tree skirt
  disc(ctx, cx + 2, by + 1, 13, 4, "rgba(40,20,10,0.25)");
  odisc(ctx, cx, by, 11, 4, "#a8282b");
  disc(ctx, cx, by - 1, 9, 2, "#c43c3c");
  for (let i = -10; i <= 10; i += 3) rect(ctx, cx + i, by + 3, 1, 1, "#f2f2ec");
  rect(ctx, cx - 1, by - 6, 3, 6, "#5a3a22");
  // tiers, row by row (each tier flares out wider than the one above)
  const height = px(s.height) + 6;
  const top = by - height;
  const tiers = [
    { start: 0, len: 14, w0: 1, w1: 6 },
    { start: 9, len: 16, w0: 3, w1: 9 },
    { start: 20, len: 18, w0: 5, w1: 12 },
    { start: 33, len: 18, w0: 7, w1: 14 },
  ];
  for (const tier of tiers) {
    for (let i = 0; i < tier.len; i++) {
      const y = top + tier.start + i;
      if (y > by - 5) break;
      const half = Math.round(tier.w0 + (tier.w1 - tier.w0) * (i / (tier.len - 1)));
      rect(ctx, cx - half - 1, y, half * 2 + 3, 1, OUT);
      rect(ctx, cx - half, y, half * 2 + 1, 1, "#2a6b3c");
      rect(ctx, cx - half, y, Math.ceil(half * 0.6), 1, "#3b8a4c");
      rect(ctx, cx + Math.ceil(half * 0.5), y, Math.floor(half * 0.5) + 1, 1, "#1f4f2e");
      // needle texture
      if ((i + tier.start) % 3 === 0) rect(ctx, cx - half + ((i * 5) % (half * 2 + 1)), y, 1, 1, "#4aa35b");
    }
    // ragged bottom edge of the tier
    const yb = top + tier.start + tier.len - 1;
    for (let k = -tier.w1; k <= tier.w1; k += 3) rect(ctx, cx + k, yb + 1, 2, 1, "#1f4f2e");
  }
  // tinsel / bead garland swoops
  for (let g = 0; g < 4; g++) {
    const y0 = top + 12 + g * 11, half = 4 + g * 3;
    for (let k = -half; k <= half; k++) {
      const yy = y0 + Math.round((k + half) * 0.35);
      if (Math.abs(k) < half && (k & 1) === 0) rect(ctx, cx + k, yy, 1, 1, "#f5d76e");
    }
  }
  // ornaments and twinkling lights
  for (let i = 0; i < 46; i++) {
    const fy = Math.floor(8 + hash(i * 1.7) * (height - 14));
    let tier = tiers[0];
    for (const tr of tiers) if (tr.start <= fy) tier = tr;
    const rel = Math.min(1, (fy - tier.start) / (tier.len - 1));
    const half = Math.round(tier.w0 + (tier.w1 - tier.w0) * rel) - 1;
    if (half < 1) continue;
    const fx = Math.round((hash(i * 3.1) * 2 - 1) * half);
    if (i % 3 === 0) {
      const c = ["#d63031", "#f1c40f", "#e5e5e5", "#2e86de"][i % 4];
      rect(ctx, cx + fx, top + fy, 2, 2, c);
      rect(ctx, cx + fx, top + fy, 1, 1, "#ffffff");
    } else bulb(ctx, cx + fx, top + fy, i, t);
  }
  // star
  const sy = top - 3;
  const glow = Math.sin(t / 400) > 0 ? "#fff3a0" : "#ffd23f";
  rect(ctx, cx - 1, sy - 3, 3, 7, OUT);
  rect(ctx, cx - 3, sy - 1, 7, 3, OUT);
  rect(ctx, cx, sy - 2, 1, 5, glow);
  rect(ctx, cx - 2, sy, 5, 1, glow);
  rect(ctx, cx, sy, 1, 1, "#ffffff");
  // presents
  present(ctx, cx - 12, by - 3, 8, 5, 5, "#c0392b", "#f1c40f");
  present(ctx, cx + 4, by - 2, 7, 5, 4, "#2e86de", "#ffffff");
  present(ctx, cx - 5, by + 1, 6, 4, 4, "#27ae60", "#d63031");
  present(ctx, cx + 9, by + 2, 5, 3, 3, "#f1c40f", "#c0392b");
  present(ctx, cx - 3, by - 6, 5, 3, 3, "#ecf0f1", "#c0392b");
}

// ---------------------------------------------------------------- overlay

type Glow = { x: number; y: number; r: number; color: string; flicker?: number };

let glows: Glow[] | null = null;

function findGlows(): Glow[] {
  const out: Glow[] = [];
  for (const s of solids) {
    const cx = px(s.x + s.w / 2), cy = px(s.y + s.h / 2);
    if (s.art === "fireplace") out.push({ x: px(s.x + s.w) - 3, y: cy - 4, r: 46, color: "255,150,60", flicker: 1 });
    if (s.art === "tree") out.push({ x: cx, y: cy - 22, r: 40, color: "255,220,140" });
    if (s.art === "table") {
      out.push({ x: cx - 12, y: cy - 10, r: 18, color: "255,190,100", flicker: 0.5 });
      out.push({ x: cx + 12, y: cy - 10, r: 18, color: "255,190,100", flicker: 0.5 });
    }
    if (s.art === "desk") out.push({ x: cx - 4, y: cy - 22, r: 22, color: "255,230,170" });
  }
  // lamp post in the front yard
  out.push({ x: px(33.8), y: px(38) - 25, r: 30, color: "255,225,150" });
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

  // snow falling over the yard
  drawSnow(ctx, t, HOUSE_WIDTH, HOUSE_DEPTH, insideHouse);
}

/**
 * Snowflakes drifting down over everything outside a floor plan of `width` ×
 * `depth` feet. `inside(x, y)` (art pixels) says where the house is, so no snow falls indoors.
 */
export function drawSnow(
  ctx: Ctx, t: number, width: number, depth: number, inside: (x: number, y: number) => boolean,
) {
  const x0 = -px(18), y0 = -px(18), w = px(width + 36), h = px(depth + 36);
  const count = Math.round(700 * ((width + 36) * (depth + 36)) / (84 * 80.5));
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < count; i++) {
    const speed = 0.01 + hash(i) * 0.015;
    const x = Math.floor(x0 + ((hash(i * 2.7) * w + Math.sin(t / 1100 + i) * 4) % w));
    const y = Math.floor(y0 + ((hash(i * 5.3) * h + t * speed) % h));
    if (inside(x, y)) continue;
    ctx.fillRect(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
}
