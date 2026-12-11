// Ground layer: floor textures, rugs and the snowy yard. Static, so it is
// rendered once into an offscreen canvas and blitted every frame.
import { HOUSE_DEPTH, HOUSE_WIDTH, floors, solids, type Floor } from "../houseMap";
import { OUT, disc, dither, mix, odisc, px, ramp, rect, rng, type Ctx } from "./draw";

/** How far (feet) the yard extends past the house on every side. */
const MARGIN = 18;
const SNOW = "#dde7f1";

type Tex = Floor["tex"];
type Rand = () => number;

// ---------------------------------------------------------------- wood

const PLANKS: Record<"wood" | "darkwood", { cols: string[]; seam: string; grain: string; knot: string }> = {
  wood: {
    cols: ["#e6c48f", "#dfba84", "#eacb98", "#d9b37c", "#e3bf88", "#dcb680"],
    seam: "#9a7247", grain: "#c79d66", knot: "#9e7446",
  },
  darkwood: {
    cols: ["#8f5d38", "#844f30", "#9a683f", "#7b4b2d", "#8a5a36"],
    seam: "#3b2314", grain: "#62391f", knot: "#4a2a17",
  },
};

/** One board: base tone, wavy grain streaks, maybe a knot, bevelled edges. */
function plank(ctx: Ctx, x: number, y: number, len: number, h: number, kind: "wood" | "darkwood", r: Rand) {
  const { cols, seam, grain, knot } = PLANKS[kind];
  const c = cols[Math.floor(r() * cols.length)];
  const [, dark, , light, hi] = ramp(c);
  rect(ctx, x, y, len, h, c);
  // slow tonal drift along the board: one end a touch lighter or darker
  const drift = r() < 0.5 ? light : dark;
  const dl = Math.floor(len * (0.2 + r() * 0.3));
  if (r() < 0.5) dither(ctx, x, y + 1, dl, h - 3, mix(c, drift, 0.25));
  else dither(ctx, x + len - dl, y + 1, dl, h - 3, mix(c, drift, 0.25));
  // grain streaks that wander up and down a pixel
  const streaks = 2 + Math.floor(r() * 3);
  for (let s = 0; s < streaks; s++) {
    let gy = 1 + Math.floor(r() * (h - 3));
    const col = r() < 0.7 ? mix(c, grain, 0.55 + r() * 0.3) : mix(c, hi, 0.6);
    let gx = Math.floor(r() * 6);
    while (gx < len - 2) {
      const run = 4 + Math.floor(r() * 14);
      rect(ctx, x + gx, y + gy, Math.min(run, len - 1 - gx), 1, col);
      gx += run + Math.floor(r() * 5);
      if (r() < 0.35) gy = Math.max(1, Math.min(h - 3, gy + (r() < 0.5 ? -1 : 1)));
    }
  }
  // cathedral grain arc now and then
  if (r() < 0.25 && len > 30) {
    const ax = x + 8 + Math.floor(r() * (len - 24));
    const col = mix(c, grain, 0.7);
    rect(ctx, ax, y + 2, 10, 1, col);
    rect(ctx, ax + 2, y + 3, 6, 1, col);
    rect(ctx, ax + 4, y + 4, 2, 1, col);
  }
  if (r() < 0.12 && len > 20) {
    const kx = x + 6 + Math.floor(r() * (len - 12)), ky = y + 2 + Math.floor(r() * (h - 5));
    rect(ctx, kx - 3, ky, 8, 1, mix(c, grain, 0.6));
    rect(ctx, kx - 1, ky - 1, 4, 3, mix(c, knot, 0.6));
    rect(ctx, kx, ky, 2, 1, knot);
  }
  rect(ctx, x, y, len, 1, mix(c, hi, 0.55)); // top bevel catches the light
  rect(ctx, x, y + h - 2, len, 1, mix(c, dark, 0.6));
  rect(ctx, x, y + h - 1, len, 1, seam);
  rect(ctx, x, y, 1, h - 1, seam); // butt joint
  rect(ctx, x + 1, y + 1, 1, h - 3, mix(c, hi, 0.4));
}

function planks(ctx: Ctx, x: number, y: number, w: number, h: number, kind: "wood" | "darkwood", seed: number) {
  const r = rng(seed);
  const rowH = 8; // 6" boards
  for (let ry = Math.floor(y / rowH) * rowH; ry < y + h; ry += rowH) {
    let rx = Math.floor(x / 16) * 16 - Math.floor(r() * 80);
    while (rx < x + w) {
      const len = 40 + Math.floor(r() * 7) * 12;
      plank(ctx, rx, ry, len, rowH, kind, r);
      rx += len;
    }
  }
  // soft window sheen: broad diagonal light bands across the boards
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const bx = x + Math.floor(r() * w), bw = 24 + Math.floor(r() * 40);
    ctx.fillStyle = kind === "wood" ? "rgba(255,248,225,0.07)" : "rgba(255,230,200,0.05)";
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx + bw, y);
    ctx.lineTo(bx + bw - h * 0.6, y + h);
    ctx.lineTo(bx - h * 0.6, y + h);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- tile & stone

function tiles(
  ctx: Ctx, x: number, y: number, w: number, h: number, size: number,
  cols: string[], grout: string, seed: number, stagger = false,
) {
  const r = rng(seed);
  for (let row = 0, ty = Math.floor(y / size) * size; ty < y + h; ty += size, row++) {
    const off = stagger && row % 2 ? Math.floor(size / 2) : 0;
    for (let tx = Math.floor(x / size) * size - off; tx < x + w; tx += size) {
      const c = cols[Math.floor(r() * cols.length)];
      const [deep, dark, , light, hi] = ramp(c);
      rect(ctx, tx, ty, size, size, grout);
      rect(ctx, tx + 1, ty + 1, size - 1, size - 1, c);
      rect(ctx, tx + 1, ty + 1, size - 2, 1, hi);
      rect(ctx, tx + 1, ty + 2, 1, size - 3, light);
      rect(ctx, tx + 2, ty + size - 1, size - 2, 1, dark);
      rect(ctx, tx + size - 1, ty + 2, 1, size - 2, dark);
      // mottled stone / glaze speckle
      const n = Math.floor(size * size / 14);
      for (let i = 0; i < n; i++) {
        rect(ctx, tx + 2 + Math.floor(r() * (size - 4)), ty + 2 + Math.floor(r() * (size - 4)), 1, 1, r() < 0.5 ? light : dark);
      }
      if (size >= 12) {
        // a darker vein or chipped corner on bigger stones
        if (r() < 0.4) {
          let vx = tx + 2 + Math.floor(r() * (size - 4)), vy = ty + 2;
          while (vy < ty + size - 2) {
            rect(ctx, vx, vy, 1, 1, mix(c, deep, 0.5));
            vy++;
            vx = Math.max(tx + 2, Math.min(tx + size - 3, vx + Math.floor(r() * 3) - 1));
          }
        }
        if (r() < 0.25) rect(ctx, tx + size - 3, ty + size - 3, 2, 2, grout);
      }
    }
  }
}

function concrete(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const base = "#a8a9a5";
  const [deep, dark, , light, hi] = ramp(base);
  rect(ctx, x, y, w, h, base);
  // big soft mottles
  for (let i = 0; i < (w * h) / 900; i++) {
    disc(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 8 + Math.floor(r() * 20), 4 + Math.floor(r() * 10),
      r() < 0.5 ? "rgba(255,255,250,0.05)" : "rgba(40,40,50,0.05)");
  }
  // aggregate speckle
  for (let i = 0; i < (w * h) / 10; i++) {
    const v = r();
    rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, v < 0.4 ? light : v < 0.8 ? dark : v < 0.93 ? hi : deep);
  }
  // saw-cut expansion joints every 10'
  for (let xx = x + 160; xx < x + w; xx += 160) { rect(ctx, xx, y, 1, h, deep); rect(ctx, xx + 1, y, 1, h, light); }
  for (let yy = y + 160; yy < y + h; yy += 160) { rect(ctx, x, yy, w, 1, deep); rect(ctx, x, yy + 1, w, 1, light); }
  // hairline cracks wandering out from the joints
  for (let i = 0; i < 9; i++) {
    let cx = x + Math.floor(r() * w), cy = y + Math.floor(r() * h);
    const dx = r() < 0.5 ? 1 : -1;
    for (let s = 0; s < 40 + r() * 70; s++) {
      rect(ctx, cx, cy, 1, 1, deep);
      if (r() < 0.3) rect(ctx, cx, cy + 1, 1, 1, light);
      if (r() < 0.6) cx += dx; else cy += r() < 0.5 ? 1 : -1;
      if (r() < 0.03) { // branch
        let bx = cx, by = cy;
        for (let b = 0; b < 12; b++) { rect(ctx, bx, by, 1, 1, dark); bx -= dx; by += 1; if (r() < 0.5) by += 1; }
      }
    }
  }
  // oil stains where the cars park: dark core, dithered soft edge
  const stain = (sx: number, sy: number, rx: number, ry: number) => {
    disc(ctx, sx, sy, rx + 3, ry + 2, "rgba(50,48,46,0.08)");
    disc(ctx, sx, sy, rx, ry, "rgba(45,42,40,0.16)");
    disc(ctx, sx + 2, sy, Math.floor(rx * 0.55), Math.floor(ry * 0.55), "rgba(30,28,30,0.22)");
    rect(ctx, sx - 3, sy - 1, 2, 1, "rgba(160,140,200,0.18)"); // rainbow sheen
    rect(ctx, sx + 4, sy + 1, 3, 1, "rgba(140,200,180,0.15)");
  };
  stain(x + Math.floor(w * 0.3), y + Math.floor(h * 0.6), 26, 11);
  stain(x + Math.floor(w * 0.72), y + Math.floor(h * 0.55), 18, 8);
  // tire scuffs
  for (const tx of [0.22, 0.38, 0.62, 0.8]) {
    for (let yy = y + Math.floor(h * 0.25); yy < y + h - 6; yy += 3) {
      if (r() < 0.6) rect(ctx, x + Math.floor(w * tx) + Math.floor(r() * 3), yy, 4, 1, "rgba(40,40,40,0.06)");
    }
  }
  // floor drain
  const dx = x + Math.floor(w * 0.5), dy = y + Math.floor(h * 0.45);
  odisc(ctx, dx, dy, 5, 4, "#6f706c");
  for (let i = -3; i <= 3; i += 2) rect(ctx, dx + i, dy - 2, 1, 5, "#3e3f3c");
}

function floorTex(ctx: Ctx, f: Floor, i: number) {
  const x = px(f.x), y = px(f.y), w = px(f.x + f.w) - x, h = px(f.y + f.h) - y;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const t: Tex = f.tex;
  // every wood floor shares one seed so the main floor reads as one continuous oak floor
  if (t === "wood") planks(ctx, x, y, w, h, t, 101);
  else if (t === "darkwood") planks(ctx, x, y, w, h, t, 202 + i);
  else if (t === "tile") tiles(ctx, x, y, w, h, 24, ["#ece6d8", "#e8e1d2", "#efe9dc"], "#c6bba6", 7 + i);
  else if (t === "smalltile") tiles(ctx, x, y, w, h, 8, ["#e9f0f4", "#e1eaf0", "#f0f5f8", "#dce7ee"], "#aebdc6", 9 + i);
  else if (t === "concrete") concrete(ctx, x, y, w, h, 13 + i);
  else tiles(ctx, x, y, w, h, 16, ["#6f757b", "#686d70", "#787c82", "#61686c", "#707a74", "#7a7570"], "#3f4245", 3 + i, true);
  ctx.restore();
}

// ---------------------------------------------------------------- rugs

/** Rectangular rug: woven field, patterned border band, medallion and fringe. */
function rug(
  ctx: Ctx, fx: number, fy: number, fw: number, fh: number,
  field: string, border: string, inner: string, accent: string,
) {
  const x = px(fx), y = px(fy), w = px(fx + fw) - x, h = px(fy + fh) - y;
  const small = w < 40 || h < 30;
  const bw = small ? 3 : 8; // border band width
  rect(ctx, x + 2, y + 2, w, h, "rgba(60,30,10,0.18)");
  rect(ctx, x, y, w, h, mix(border, "#2a1c1c", 0.35));
  rect(ctx, x + 1, y + 1, w - 2, h - 2, border);
  // border motif: running diamonds along the band
  if (!small) {
    const bd = mix(border, accent, 0.55);
    for (let i = x + 6; i < x + w - 6; i += 8) {
      for (const by of [y + 4, y + h - 5]) { rect(ctx, i, by - 1, 1, 3, bd); rect(ctx, i - 1, by, 3, 1, bd); }
    }
    for (let j = y + 6; j < y + h - 6; j += 8) {
      for (const bx of [x + 4, x + w - 5]) { rect(ctx, bx, j - 1, 1, 3, bd); rect(ctx, bx - 1, j, 3, 1, bd); }
    }
  }
  rect(ctx, x + bw - 2, y + bw - 2, w - bw * 2 + 4, h - bw * 2 + 4, inner);
  rect(ctx, x + bw - 1, y + bw - 1, w - bw * 2 + 2, h - bw * 2 + 2, mix(inner, "#2a1c1c", 0.25));
  const ix = x + bw, iy = y + bw, iw = w - bw * 2, ih = h - bw * 2;
  rect(ctx, ix, iy, iw, ih, field);
  // weave texture
  const fd = mix(field, "#2a1c1c", 0.12), fl = mix(field, "#fff6e0", 0.1);
  for (let yy = iy; yy < iy + ih; yy += 2) for (let xx = ix + ((yy >> 1) & 1) * 2; xx < ix + iw; xx += 4) rect(ctx, xx, yy, 1, 1, fd);
  for (let yy = iy + 1; yy < iy + ih; yy += 4) for (let xx = ix + 3; xx < ix + iw; xx += 6) rect(ctx, xx, yy, 1, 1, fl);
  if (!small) {
    // lattice of little flowers
    for (let yy = iy + 10, k = 0; yy < iy + ih - 8; yy += 12, k++) {
      for (let xx = ix + 10 + (k % 2) * 6; xx < ix + iw - 8; xx += 12) {
        rect(ctx, xx, yy - 1, 1, 3, accent);
        rect(ctx, xx - 1, yy, 3, 1, accent);
        rect(ctx, xx, yy, 1, 1, mix(accent, "#fffaf0", 0.5));
      }
    }
    // central medallion: nested diamonds
    const cx = ix + Math.floor(iw / 2), cy = iy + Math.floor(ih / 2);
    const R = Math.floor(Math.min(iw, ih) * 0.28);
    const rings = [inner, accent, field, border, accent];
    for (let k = 0; k < rings.length; k++) {
      const rr = Math.floor(R * (1 - k / rings.length));
      for (let d = -rr; d <= rr; d++) {
        const half = Math.floor((rr - Math.abs(d)) * 1.2);
        rect(ctx, cx - half, cy + d, half * 2 + 1, 1, rings[k]);
      }
    }
    // corner triangles
    for (const [sx, sy] of [[ix, iy], [ix + iw - 1, iy], [ix, iy + ih - 1], [ix + iw - 1, iy + ih - 1]]) {
      for (let d = 0; d < 7; d++) {
        const ddx = sx === ix ? 0 : -(6 - d);
        rect(ctx, sx + ddx, sy + (sy === iy ? d : -d), 7 - d, 1, inner);
      }
    }
  }
  // fringe tassels on the short ends
  const fr = "#efe6d2", frd = "#cbbf9f";
  if (w >= h) {
    for (let yy = y + 1; yy < y + h - 1; yy += 2) {
      rect(ctx, x - 3, yy, 3, 1, fr); rect(ctx, x - 3, yy, 1, 1, frd);
      rect(ctx, x + w, yy, 3, 1, fr); rect(ctx, x + w + 2, yy, 1, 1, frd);
    }
  } else {
    for (let xx = x + 1; xx < x + w - 1; xx += 2) {
      rect(ctx, xx, y - 3, 1, 3, fr); rect(ctx, xx, y - 3, 1, 1, frd);
      rect(ctx, xx, y + h, 1, 3, fr); rect(ctx, xx, y + h + 2, 1, 1, frd);
    }
  }
}

function doormat(ctx: Ctx, fx: number, fy: number, fw: number, fh: number) {
  const x = px(fx), y = px(fy), w = px(fx + fw) - x, h = px(fy + fh) - y;
  rect(ctx, x + 1, y + 2, w, h, "rgba(40,20,10,0.25)");
  rect(ctx, x, y, w, h, "#3d2a1c");
  rect(ctx, x + 1, y + 1, w - 2, h - 2, "#6e4f2c");
  const r = rng(x * 7 + y);
  // coir bristles
  for (let yy = y + 3; yy < y + h - 3; yy++) {
    for (let xx = x + 3; xx < x + w - 3; xx++) {
      const v = r();
      if (v < 0.3) rect(ctx, xx, yy, 1, 1, "#8f6c3e");
      else if (v < 0.42) rect(ctx, xx, yy, 1, 1, "#a8844f");
      else if (v < 0.48) rect(ctx, xx, yy, 1, 1, "#5e4224");
    }
  }
  // red-and-green holiday stripes
  rect(ctx, x + 3, y + 3, w - 6, 1, "#a8322b");
  rect(ctx, x + 3, y + h - 4, w - 6, 1, "#a8322b");
  rect(ctx, x + 3, y + 4, w - 6, 1, "#2f6b3a");
  rect(ctx, x + 3, y + h - 5, w - 6, 1, "#2f6b3a");
  // holly sprig in the middle
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  rect(ctx, cx - 5, cy, 4, 2, "#2f6b3a"); rect(ctx, cx + 2, cy, 4, 2, "#2f6b3a");
  rect(ctx, cx - 1, cy - 1, 2, 2, "#c0392b"); rect(ctx, cx, cy + 1, 2, 2, "#e74c3c");
}

// ---------------------------------------------------------------- yard

/** Snow-covered pine tree drawn flat into the yard. Base at (cx, by); size ~ half-width of the bottom tier. */
function pine(ctx: Ctx, cx: number, by: number, size: number) {
  const r = rng(cx * 31 + by);
  disc(ctx, cx + 8, by + 1, size + 6, 6, "rgba(90,110,150,0.22)");
  disc(ctx, cx + 6, by, size, 4, "rgba(90,110,150,0.2)");
  rect(ctx, cx - 3, by - 12, 7, 13, OUT);
  rect(ctx, cx - 2, by - 12, 5, 12, "#5a3a24");
  rect(ctx, cx - 2, by - 12, 2, 12, "#6f4a2e");
  rect(ctx, cx + 2, by - 12, 1, 12, "#3e2717");
  const [deep, dark, mid, light] = ["#163d2b", "#1f5137", "#2b6a45", "#3c8656"];
  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const tw = Math.round(size * (1 - t * 0.2));
    const hgt = Math.round(size * 0.9) + 4;
    const top = by - 8 - Math.round((t + 1) * size * 0.72) - 2;
    for (let i = 0; i < hgt; i++) {
      const half = Math.max(1, Math.round(((i + 1) / hgt) * tw));
      const yy = top + i;
      rect(ctx, cx - half - 1, yy, half * 2 + 3, 1, OUT);
      rect(ctx, cx - half, yy, half * 2 + 1, 1, mid);
      rect(ctx, cx - half, yy, Math.ceil(half * 0.45), 1, light);
      rect(ctx, cx + Math.ceil(half * 0.3), yy, Math.floor(half * 0.7) + 1, 1, dark);
      rect(ctx, cx + Math.ceil(half * 0.75), yy, Math.floor(half * 0.25) + 1, 1, deep);
      // needle flecks
      for (let k = 0; k < half / 3; k++) rect(ctx, cx - half + Math.floor(r() * half * 2), yy, 1, 1, r() < 0.5 ? deep : light);
    }
    // jagged hem and snow resting on the boughs
    for (let k = -tw; k <= tw; k += 3) rect(ctx, cx + k, top + hgt, 2, 1 + (k & 1), OUT);
    for (let i = 2; i < hgt - 1; i += 4) {
      const half = Math.round(((i + 1) / hgt) * tw);
      const sw = Math.max(2, Math.round(half * (0.6 + r() * 0.5)));
      const sx = cx - half + Math.floor(r() * 3);
      rect(ctx, sx, top + i, sw, 2, "#e3ecf5");
      rect(ctx, sx + 1, top + i, sw - 2, 1, "#ffffff");
      rect(ctx, sx + sw - 2, top + i + 2, 2, 1, "#c4d3e4");
    }
    rect(ctx, cx - tw + 1, top + hgt - 2, Math.round(tw * 1.1), 2, "#eef4fa");
  }
  rect(ctx, cx - 1, by - 8 - Math.round(tiers * size * 0.72) - 4, 3, 3, "#ffffff");
}

function bush(ctx: Ctx, cx: number, cy: number) {
  disc(ctx, cx + 4, cy + 5, 12, 3, "rgba(90,110,150,0.25)");
  odisc(ctx, cx, cy, 11, 7, "#24533a");
  disc(ctx, cx - 2, cy - 1, 9, 5, "#2d5e3e");
  disc(ctx, cx - 4, cy - 2, 5, 3, "#3a7550");
  disc(ctx, cx + 4, cy + 3, 6, 3, "#1c4430");
  // snow cap
  disc(ctx, cx - 1, cy - 5, 9, 2, "#dfe8f2");
  disc(ctx, cx - 2, cy - 6, 7, 1, "#ffffff");
  // holly berries
  for (const [bx, by] of [[4, 0], [-6, 2], [1, 3], [7, -2], [-3, -1]]) {
    rect(ctx, cx + bx, cy + by, 2, 2, "#b8262b");
    rect(ctx, cx + bx, cy + by, 1, 1, "#ff6b5e");
  }
}

function snowman(ctx: Ctx, cx: number, by: number) {
  disc(ctx, cx + 8, by + 2, 18, 4, "rgba(90,110,150,0.3)");
  const ball = (y: number, rx: number, ry: number) => {
    odisc(ctx, cx, y, rx, ry, "#f2f6fb");
    disc(ctx, cx + Math.floor(rx * 0.25), y + Math.floor(ry * 0.3), Math.floor(rx * 0.75), Math.floor(ry * 0.65), "#dfe8f2");
    disc(ctx, cx + Math.floor(rx * 0.4), y + Math.floor(ry * 0.45), Math.floor(rx * 0.5), Math.floor(ry * 0.4), "#c9d6e6");
    disc(ctx, cx - Math.floor(rx * 0.35), y - Math.floor(ry * 0.4), Math.floor(rx * 0.35), Math.floor(ry * 0.3), "#ffffff");
  };
  ball(by - 12, 14, 12);
  ball(by - 32, 10, 8);
  ball(by - 48, 8, 8);
  // coal eyes, carrot nose, smile
  rect(ctx, cx - 4, by - 51, 2, 2, OUT); rect(ctx, cx + 2, by - 51, 2, 2, OUT);
  rect(ctx, cx - 1, by - 47, 7, 2, "#e67e22"); rect(ctx, cx - 1, by - 47, 7, 1, "#f39c4a"); rect(ctx, cx + 5, by - 46, 2, 1, "#c0611a");
  for (const [sx, sy] of [[-4, -43], [-2, -42], [0, -42], [2, -42], [4, -43]]) rect(ctx, cx + sx, by + sy, 1, 1, OUT);
  // scarf
  rect(ctx, cx - 9, by - 41, 19, 4, OUT);
  rect(ctx, cx - 8, by - 40, 17, 3, "#c0392b");
  for (let i = -7; i < 9; i += 4) rect(ctx, cx + i, by - 40, 2, 3, "#f2f2ec");
  rect(ctx, cx + 4, by - 37, 5, 9, OUT);
  rect(ctx, cx + 5, by - 37, 3, 8, "#a8282b");
  rect(ctx, cx + 5, by - 33, 3, 1, "#f2f2ec");
  // buttons
  for (const yy of [-34, -28, -20, -12]) { rect(ctx, cx - 1, by + yy, 2, 2, OUT); rect(ctx, cx - 1, by + yy, 1, 1, "#4a4a4a"); }
  // stick arms with twig fingers
  for (let i = 0; i < 12; i++) {
    rect(ctx, cx - 10 - i, by - 34 - Math.floor(i / 2), 1, 2, "#5a3a22");
    rect(ctx, cx + 10 + i, by - 34 - Math.floor(i / 3), 1, 2, "#5a3a22");
  }
  rect(ctx, cx - 20, by - 42, 1, 3, "#5a3a22"); rect(ctx, cx + 21, by - 41, 2, 1, "#5a3a22");
  // top hat with a holly band
  rect(ctx, cx - 10, by - 58, 21, 4, OUT);
  rect(ctx, cx - 9, by - 57, 19, 2, "#2a2a2e");
  rect(ctx, cx - 7, by - 70, 15, 13, OUT);
  rect(ctx, cx - 6, by - 69, 13, 12, "#2a2a2e");
  rect(ctx, cx - 6, by - 69, 3, 12, "#3d3d44");
  rect(ctx, cx - 6, by - 61, 13, 2, "#c0392b");
  rect(ctx, cx + 3, by - 63, 3, 2, "#2f6b3a"); rect(ctx, cx + 4, by - 62, 2, 2, "#e74c3c");
}

function lampPost(ctx: Ctx, x: number, by: number) {
  disc(ctx, x + 6, by + 1, 10, 3, "rgba(90,110,150,0.3)");
  // base
  rect(ctx, x - 5, by - 6, 11, 7, OUT);
  rect(ctx, x - 4, by - 5, 9, 5, "#2b2b30");
  rect(ctx, x - 4, by - 5, 9, 1, "#4a4a52");
  // pole
  rect(ctx, x - 2, by - 46, 5, 41, OUT);
  rect(ctx, x - 1, by - 46, 3, 41, "#2b2b30");
  rect(ctx, x - 1, by - 46, 1, 41, "#55555e");
  // candy-cane ribbon
  for (let yy = by - 44; yy < by - 8; yy += 6) rect(ctx, x - 1, yy, 3, 2, "#c0392b");
  // lantern
  rect(ctx, x - 7, by - 60, 15, 15, OUT);
  rect(ctx, x - 6, by - 59, 13, 13, "#ffe7a3");
  rect(ctx, x - 4, by - 57, 9, 9, "#fff6d8");
  rect(ctx, x - 1, by - 55, 3, 5, "#ffffff");
  rect(ctx, x, by - 59, 1, 13, OUT);
  rect(ctx, x - 6, by - 53, 13, 1, OUT);
  rect(ctx, x - 9, by - 63, 19, 4, OUT);
  rect(ctx, x - 8, by - 62, 17, 2, "#2b2b30");
  rect(ctx, x - 9, by - 65, 19, 2, "#f4f8fc"); // snow on the cap
  rect(ctx, x - 2, by - 67, 5, 3, OUT);
  // little wreath bow on the pole
  rect(ctx, x - 4, by - 42, 3, 3, "#c0392b"); rect(ctx, x + 2, by - 42, 3, 3, "#c0392b");
}

/** A boot print pair or a dog paw print pressed into the snow. */
function bootPrint(ctx: Ctx, x: number, y: number) {
  rect(ctx, x, y, 3, 5, "#b3c3d8");
  rect(ctx, x, y + 6, 3, 2, "#b3c3d8");
  rect(ctx, x, y, 3, 1, "#9fb2cc");
  rect(ctx, x + 3, y + 1, 1, 4, "#f4f8fc");
}
function pawPrint(ctx: Ctx, x: number, y: number) {
  rect(ctx, x, y + 2, 3, 2, "#b3c3d8");
  rect(ctx, x - 1, y, 1, 1, "#b3c3d8");
  rect(ctx, x + 1, y - 1, 1, 1, "#b3c3d8");
  rect(ctx, x + 3, y, 1, 1, "#b3c3d8");
}

function yard(ctx: Ctx) {
  const W = HOUSE_WIDTH, D = HOUSE_DEPTH;
  const x0 = px(-MARGIN), y0 = px(-MARGIN);
  const w = px(W + MARGIN * 2), h = px(D + MARGIN * 2);
  rect(ctx, x0, y0, w, h, SNOW);
  const r = rng(42);
  // drifts: soft mounds, lit on top and shaded blue along their lower edge
  for (let i = 0; i < 260; i++) {
    const dx = x0 + Math.floor(r() * w), dy = y0 + Math.floor(r() * h);
    const rx = 12 + Math.floor(r() * 30), ry = 3 + Math.floor(r() * 7);
    disc(ctx, dx + 2, dy + 2, rx, ry, "#ccd9e7");
    disc(ctx, dx, dy, rx, ry, "#e6eef6");
    disc(ctx, dx - Math.floor(rx * 0.2), dy - Math.floor(ry * 0.4), Math.floor(rx * 0.6), Math.max(1, Math.floor(ry * 0.4)), "#f1f6fb");
  }
  // wind ripples
  for (let i = 0; i < 160; i++) {
    const rx = x0 + Math.floor(r() * w), ry = y0 + Math.floor(r() * h), len = 6 + Math.floor(r() * 14);
    rect(ctx, rx, ry, len, 1, "#d0dceb");
    rect(ctx, rx + 1, ry - 1, len - 2, 1, "#f4f8fc");
  }
  // sparkle and shade speckles
  for (let i = 0; i < 9000; i++) {
    const v = r();
    const c = v < 0.5 ? "#f7fbff" : v < 0.92 ? "#cad7e6" : "#ffffff";
    rect(ctx, x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 1, 1, c);
  }
  for (let i = 0; i < 120; i++) { // glints
    const gx = x0 + Math.floor(r() * w), gy = y0 + Math.floor(r() * h);
    rect(ctx, gx - 1, gy, 3, 1, "#ffffff"); rect(ctx, gx, gy - 1, 1, 3, "#ffffff");
  }
  // blue shadow cast by the house along its outside edges (soft falloff)
  const cast = (x: number, y: number, ww: number, hh: number, vertical: boolean) => {
    for (let k = 0; k < 3; k++) {
      const a = [0.28, 0.17, 0.08][k];
      ctx.fillStyle = `rgba(100,125,170,${a})`;
      const s = Math.floor((vertical ? ww : hh) / 3);
      if (vertical) ctx.fillRect(x + k * s, y, s, hh); else ctx.fillRect(x, y + k * s, ww, s);
    }
  };
  cast(px(W), px(-2.5), px(1.5), px(D + 2.5), true);
  cast(0, px(D), px(31.5), px(1.5), false);
  cast(px(31.5), px(35), px(16.5), px(1.5), false);
  rect(ctx, px(-1), 0, px(1), px(D), "rgba(110,135,175,0.18)");

  // shoveled stone path from the front door down to the street
  const pL = px(34.9), pR = px(38.6), pTop = px(35), pBot = px(D + MARGIN);
  rect(ctx, pL, pTop, pR - pL, pBot - pTop, "#c3cfdc"); // packed snow between stones
  for (let yy = pTop + 2, row = 0; yy < pBot; row++) {
    const sh = 12 + Math.floor(r() * 6);
    let xx = pL + 2 + (row % 2 ? Math.floor(r() * 8) : 0);
    while (xx < pR - 6) {
      const sw = Math.min(pR - 2 - xx, 14 + Math.floor(r() * 12));
      if (sw < 6) break;
      const c = ["#8d8f94", "#83878c", "#979a9e", "#8a8780"][Math.floor(r() * 4)];
      const [deep, dark, , light, hi] = ramp(c);
      rect(ctx, xx, yy, sw, sh, OUT);
      rect(ctx, xx + 1, yy + 1, sw - 2, sh - 2, c);
      rect(ctx, xx + 2, yy + 1, sw - 4, 1, hi);
      rect(ctx, xx + 1, yy + 2, 1, sh - 4, light);
      rect(ctx, xx + 2, yy + sh - 2, sw - 3, 1, dark);
      for (let k = 0; k < sw * sh / 12; k++) rect(ctx, xx + 2 + Math.floor(r() * (sw - 4)), yy + 2 + Math.floor(r() * (sh - 4)), 1, 1, r() < 0.5 ? dark : light);
      rect(ctx, xx, yy, 1, 1, "#c3cfdc"); rect(ctx, xx + sw - 1, yy, 1, 1, "#c3cfdc");
      rect(ctx, xx, yy + sh - 1, 1, 1, deep);
      // leftover snow on some stones
      if (r() < 0.35) { disc(ctx, xx + Math.floor(sw / 2), yy + 3, Math.floor(sw / 4), 1, "#eef3f8"); }
      xx += sw + 2;
    }
    yy += sh + 2;
  }
  // plowed banks either side of the path
  for (let yy = pTop; yy < pBot; yy += 2) {
    const bl = 3 + Math.floor(r() * 3), br = 3 + Math.floor(r() * 3);
    rect(ctx, pL - bl, yy, bl, 2, "#f6f9fd"); rect(ctx, pL - 1, yy, 1, 2, "#b6c6da");
    rect(ctx, pR, yy, br, 2, "#f6f9fd"); rect(ctx, pR, yy, 1, 2, "#b6c6da");
  }
  // footprints wandering across the front yard, with the dog's paws trotting alongside
  for (let i = 0; i < 22; i++) {
    const fx = px(6) + i * 16, fy = px(49) + Math.round(Math.sin(i * 0.5) * 10);
    bootPrint(ctx, fx, fy + (i % 2) * 7);
  }
  for (let i = 0; i < 30; i++) {
    const fx = px(7) + i * 12 + Math.round(Math.sin(i * 1.3) * 3), fy = px(51) + Math.round(Math.sin(i * 0.35) * 16);
    pawPrint(ctx, fx, fy + (i % 2) * 5);
  }

  // yard decorations
  pine(ctx, px(4), px(51), 15);
  pine(ctx, px(-3), px(14), 17);
  pine(ctx, px(-4), px(29), 19);
  pine(ctx, px(-5), px(52), 13);
  pine(ctx, px(52), px(10), 17);
  pine(ctx, px(53), px(30), 19);
  pine(ctx, px(44), px(48), 15);
  pine(ctx, px(-2), px(38), 16);
  snowman(ctx, px(19), px(50));
  lampPost(ctx, px(33.8), px(39.6));
  for (const bx of [32.5, 41, 45]) bush(ctx, px(bx), px(35.9));
}

function rugs(ctx: Ctx) {
  // living room: red & cream holiday rug under the sectional
  rug(ctx, 5.2, 6.2, 9.6, 9.6, "#9e2b2b", "#e9dcc0", "#2f5a3c", "#d9b25c");
  // dining: cream rug under the table and chairs
  rug(ctx, 18.2, 3.4, 13.6, 8.4, "#ece3cf", "#7a5a3c", "#c7b590", "#b89f6e");
  // kitchen runner in front of the sink
  rug(ctx, 38.5, 2.9, 5.5, 1.4, "#3f5f7a", "#2b3f52", "#d8c9a3", "#d8c9a3");
  // office rug under the desk
  rug(ctx, 40.6, 28.1, 6.4, 5.6, "#5b6e5a", "#3e4c3d", "#d8c9a3", "#c9b88f");
  // bath mat
  rug(ctx, 32, 30.6, 1.6, 1.4, "#8fb3c8", "#6d95ad", "#e9f0f4", "#e9f0f4");
  doormat(ctx, 35.6, 33.1, 2.3, 1.2);
  doormat(ctx, 35.6, 35.1, 2.3, 1);
}

/** Darken the floor just below/right of walls for a soft ambient-occlusion falloff. */
function wallShade(ctx: Ctx) {
  for (const s of solids) {
    if (s.kind !== "wall" && s.art !== "pantry" && s.art !== "closets") continue;
    const x = px(s.x), y = px(s.y), w = px(s.x + s.w) - x, h = px(s.y + s.h) - y;
    for (let k = 0; k < 6; k++) {
      const a = 0.2 * (1 - k / 6);
      rect(ctx, x + k, y + h + k, w, 1, `rgba(60,35,20,${a.toFixed(3)})`);
    }
    for (let k = 0; k < 4; k++) rect(ctx, x + w + k, y + k, 1, h, `rgba(60,35,20,${(0.14 * (1 - k / 4)).toFixed(3)})`);
  }
}

let cache: HTMLCanvasElement | null = null;

function build() {
  const c = document.createElement("canvas");
  c.width = px(HOUSE_WIDTH + MARGIN * 2);
  c.height = px(HOUSE_DEPTH + MARGIN * 2);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(MARGIN), px(MARGIN));
  yard(ctx);
  floors.forEach((f, i) => floorTex(ctx, f, i));
  rugs(ctx);
  wallShade(ctx);
  return c;
}

export function drawGround(ctx: Ctx) {
  if (!cache) cache = build();
  // plain snow beyond the cached yard in case the view is very large
  rect(ctx, px(-MARGIN) - 4000, px(-MARGIN) - 4000, cache.width + 8000, cache.height + 8000, SNOW);
  ctx.drawImage(cache, px(-MARGIN), px(-MARGIN));
}
