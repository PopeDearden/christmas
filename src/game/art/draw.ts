// Small pixel-drawing helpers shared by the house art modules.
import { PX_PER_FOOT as P } from "./types";

export type Ctx = CanvasRenderingContext2D;

/** Outline color used around every sprite. */
export const OUT = "#2a1c1c";

/** Feet -> art pixels, snapped to the pixel grid. */
export const px = (ft: number) => Math.round(ft * P);

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}

/** Deterministic PRNG (mulberry32) so textures look the same every load. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cheap per-index hash in [0,1). */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Oblique box: footprint (x,y,w,h) on the floor, raised by `lift` px.
 * Top face is drawn shifted up by lift, front face fills the gap below it.
 */
export function box(
  ctx: Ctx, x: number, y: number, w: number, h: number, lift: number,
  top: string, front: string, outline = OUT,
) {
  rect(ctx, x, y - lift, w, h + lift, outline);
  rect(ctx, x + 1, y - lift + 1, w - 2, h - 1, top);
  rect(ctx, x + 1, y + h - lift, w - 2, lift - 1, front);
}

/** Soft contact shadow on the floor along the front/right of a footprint. */
export function shadow(ctx: Ctx, x: number, y: number, w: number, h: number) {
  rect(ctx, x + 1, y + h, w, 2, "rgba(40,20,10,0.22)");
  rect(ctx, x + w, y + 2, 2, h - 1, "rgba(40,20,10,0.16)");
}

/** Filled pixel ellipse centered on (cx,cy) with radii rx,ry. */
export function disc(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) {
  ctx.fillStyle = c;
  for (let dy = -ry; dy <= ry; dy++) {
    const t = 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5));
    if (t < 0) continue;
    const hw = Math.round(rx * Math.sqrt(t));
    ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
  }
}

/** Outlined ellipse. */
export function odisc(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) {
  disc(ctx, cx, cy, rx + 1, ry + 1, OUT);
  disc(ctx, cx, cy, rx, ry, c);
}

/** Vertical cylinder (pot, stool, round chair): top ellipse at cy, side h px tall. */
export function cylinder(
  ctx: Ctx, cx: number, cy: number, rx: number, ry: number, h: number, top: string, side: string,
) {
  disc(ctx, cx, cy + h, rx + 1, ry + 1, OUT);
  rect(ctx, cx - rx - 1, cy, rx * 2 + 3, h, OUT);
  disc(ctx, cx, cy + h, rx, ry, side);
  rect(ctx, cx - rx, cy, rx * 2 + 1, h, side);
  disc(ctx, cx, cy, rx + 1, ry + 1, OUT);
  disc(ctx, cx, cy, rx, ry, top);
}

export const now = () => (typeof performance !== "undefined" ? performance.now() : 0);

/**
 * Carpeted stair treads between x and x + w (rows y..y+h), climbing toward +x
 * (`rising`) or dropping away (`!rising`): grey carpet with fleck, each step's
 * shade shifting as it climbs or drops, a light nosing and a dark riser shadow.
 */
export function carpetSteps(ctx: Ctx, x: number, y: number, w: number, h: number, steps: number, rising: boolean) {
  const sw = Math.floor(w / steps);
  for (let k = 0; k < steps; k++) {
    const sx = x + k * sw, stepW = k === steps - 1 ? w - k * sw : sw;
    const v = rising ? 132 + k * 7 : 150 - k * 11;
    rect(ctx, sx, y, stepW, h, `rgb(${v},${v},${v + 4})`);
    for (let i = 0; i < stepW * h; i += 5) { // carpet fleck + little pattern
      const fx = sx + ((i * 7 + k * 3) % stepW), fy = y + ((i * 3 + k) % h);
      rect(ctx, fx, fy, 1, 1, (i + k) % 2 ? `rgb(${v + 12},${v + 12},${v + 16})` : `rgb(${v - 12},${v - 12},${v - 8})`);
    }
    rect(ctx, sx, y, 1, h, `rgb(${Math.min(255, v + 40)},${Math.min(255, v + 40)},${Math.min(255, v + 44)})`); // nosing
    rect(ctx, sx + stepW - 1, y, 1, h, `rgb(${v - 40},${v - 40},${v - 36})`); // riser shadow
  }
}
