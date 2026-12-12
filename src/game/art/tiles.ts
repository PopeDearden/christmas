// Ground layer: floor textures, rugs and the snowy yard. Static, so it is
// rendered once into an offscreen canvas and blitted every frame.
import { HOUSE_DEPTH, HOUSE_WIDTH, floors, solids, type Floor } from "../houseMap";
import { OUT, disc, odisc, px, rect, rng, type Ctx } from "./draw";

/** How far (feet) the yard extends past the house on every side. */
const MARGIN = 18;
const SNOW = "#dde7f1";

type Tex = Floor["tex"];

const PLANKS: Record<"wood" | "darkwood", { cols: string[]; seam: string; grain: string }> = {
  wood: { cols: ["#e2bd85", "#d9b27a", "#e7c58f", "#d4aa70", "#ddb780"], seam: "#a87c4c", grain: "#c99f68" },
  darkwood: { cols: ["#b07a4c", "#a57045", "#b98455", "#9c683f"], seam: "#6e4426", grain: "#8f5f39" },
};

function planks(ctx: Ctx, x: number, y: number, w: number, h: number, kind: "wood" | "darkwood", seed: number) {
  const { cols, seam, grain } = PLANKS[kind];
  const r = rng(seed);
  const rowH = 4;
  for (let ry = Math.floor(y / rowH) * rowH; ry < y + h; ry += rowH) {
    let rx = Math.floor(x / 8) * 8 - Math.floor(r() * 40);
    while (rx < x + w) {
      const len = 24 + Math.floor(r() * 5) * 8;
      rect(ctx, rx, ry, len, rowH - 1, cols[Math.floor(r() * cols.length)]);
      rect(ctx, rx, ry + rowH - 1, len, 1, seam);
      rect(ctx, rx, ry, 1, rowH - 1, seam);
      // a little grain
      for (let i = 0; i < len / 10; i++) {
        rect(ctx, rx + 2 + Math.floor(r() * (len - 6)), ry + 1 + Math.floor(r() * 2), 2 + Math.floor(r() * 3), 1, grain);
      }
      rect(ctx, rx + 1, ry, len - 1, 1, "rgba(255,255,255,0.10)");
      rx += len;
    }
  }
}

function tiles(ctx: Ctx, x: number, y: number, w: number, h: number, size: number, cols: string[], grout: string, seed: number) {
  const r = rng(seed);
  for (let ty = Math.floor(y / size) * size; ty < y + h; ty += size) {
    for (let tx = Math.floor(x / size) * size; tx < x + w; tx += size) {
      rect(ctx, tx, ty, size, size, grout);
      rect(ctx, tx + 1, ty + 1, size - 1, size - 1, cols[Math.floor(r() * cols.length)]);
      rect(ctx, tx + 1, ty + 1, size - 2, 1, "rgba(255,255,255,0.35)");
      rect(ctx, tx + size - 1, ty + 2, 1, size - 2, "rgba(0,0,0,0.07)");
    }
  }
}

export function floorTex(ctx: Ctx, f: Floor, i: number) {
  const x = px(f.x), y = px(f.y), w = px(f.x + f.w) - x, h = px(f.y + f.h) - y;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const t: Tex = f.tex;
  if (t === "wood" || t === "darkwood") planks(ctx, x, y, w, h, t, 101 + i);
  else if (t === "tile") tiles(ctx, x, y, w, h, 12, ["#ece6d8", "#e8e1d2", "#efe9dc"], "#c6bba6", 7 + i);
  else if (t === "smalltile") tiles(ctx, x, y, w, h, 6, ["#e9f0f4", "#e3ebf0", "#f0f5f8"], "#b9c7cf", 9 + i);
  else if (t === "concrete") concrete(ctx, x, y, w, h, 13 + i);
  else if (t === "carpet") carpet(ctx, x, y, w, h, f.color, 17 + i);
  else tiles(ctx, x, y, w, h, 10, ["#7c7f84", "#74777c", "#83868a", "#6d7075"], "#55585c", 3 + i);
  ctx.restore();
}

function concrete(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  rect(ctx, x, y, w, h, "#a9aaa6");
  for (let i = 0; i < (w * h) / 40; i++) {
    rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, r() < 0.5 ? "#b8b9b5" : "#9a9b97");
  }
  for (let xx = x + 80; xx < x + w; xx += 80) rect(ctx, xx, y, 1, h, "#8f908c"); // expansion joints
  for (let yy = y + 80; yy < y + h; yy += 80) rect(ctx, x, yy, w, 1, "#8f908c");
  disc(ctx, x + Math.floor(w * 0.3), y + Math.floor(h * 0.6), 14, 6, "rgba(60,60,60,0.16)"); // oil stains
  disc(ctx, x + Math.floor(w * 0.7), y + Math.floor(h * 0.55), 10, 4, "rgba(60,60,60,0.12)");
}

/** Grey patterned carpet: a small repeating diamond in two greys, with fleck. */
function carpet(ctx: Ctx, x: number, y: number, w: number, h: number, base: string, seed: number) {
  const r = rng(seed);
  rect(ctx, x, y, w, h, base);
  for (let yy = Math.floor(y / 8) * 8; yy < y + h; yy += 8) {
    for (let xx = Math.floor(x / 8) * 8; xx < x + w; xx += 8) {
      // little diamond outline in each 8px cell
      for (const [dx, dy] of [[4, 1], [3, 2], [5, 2], [2, 3], [6, 3], [3, 4], [5, 4], [4, 5]]) {
        const px2 = xx + dx, py2 = yy + dy;
        if (px2 >= x && px2 < x + w && py2 >= y && py2 < y + h) rect(ctx, px2, py2, 1, 1, "rgba(60,60,66,0.16)");
      }
    }
  }
  for (let i = 0; i < (w * h) / 6; i++) {
    rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, r() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.07)");
  }
}

/** Rectangular rug with a border pattern. */
export function rug(
  ctx: Ctx, fx: number, fy: number, fw: number, fh: number,
  field: string, border: string, inner: string, accent: string,
) {
  const x = px(fx), y = px(fy), w = px(fx + fw) - x, h = px(fy + fh) - y;
  rect(ctx, x + 1, y + 1, w, h, "rgba(60,30,10,0.18)");
  rect(ctx, x, y, w, h, border);
  rect(ctx, x + 3, y + 3, w - 6, h - 6, inner);
  rect(ctx, x + 4, y + 4, w - 8, h - 8, field);
  // diamond lattice
  for (let yy = y + 8; yy < y + h - 8; yy += 8) {
    for (let xx = x + 8 + ((yy - y) % 16 === 0 ? 4 : 0); xx < x + w - 8; xx += 8) {
      rect(ctx, xx, yy - 1, 1, 3, accent);
      rect(ctx, xx - 1, yy, 3, 1, accent);
    }
  }
  // fringe on the short ends
  for (let yy = y + 1; yy < y + h - 1; yy += 2) {
    rect(ctx, x - 1, yy, 1, 1, "#efe6d2");
    rect(ctx, x + w, yy, 1, 1, "#efe6d2");
  }
}

function doormat(ctx: Ctx, fx: number, fy: number, fw: number, fh: number) {
  const x = px(fx), y = px(fy), w = px(fx + fw) - x, h = px(fy + fh) - y;
  rect(ctx, x, y, w, h, "#4b3322");
  rect(ctx, x + 1, y + 1, w - 2, h - 2, "#8a6a3f");
  for (let i = 0; i < w - 4; i += 2) rect(ctx, x + 2 + i, y + 2, 1, h - 4, "#9b7a4a");
  rect(ctx, x + 3, y + Math.floor(h / 2), w - 6, 1, "#a8322b");
}

/** Snow-covered pine tree drawn flat into the yard. Base at (cx, by). */
export function pine(ctx: Ctx, cx: number, by: number, size: number) {
  disc(ctx, cx + 3, by, size + 2, 3, "rgba(90,110,150,0.25)");
  rect(ctx, cx - 1, by - 5, 3, 5, "#4a2f1e");
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const top = by - 4 - (t + 1) * size + 2;
    const hgt = size + 3;
    for (let i = 0; i < hgt; i++) {
      const half = Math.round(((i + 1) / hgt) * (size - t * 1.5));
      const yy = top + i;
      rect(ctx, cx - half - 1, yy, half * 2 + 3, 1, OUT);
      rect(ctx, cx - half, yy, half, 1, "#2f6a43");
      rect(ctx, cx, yy, half + 1, 1, "#24553a");
      // snow on the upper-left of each tier
      if (i < hgt - 2 && i % 3 === 0) rect(ctx, cx - half, yy, Math.max(1, half - 1), 1, "#f4f8fc");
    }
    rect(ctx, cx - Math.round(size - t * 1.5), top + hgt - 1, Math.round((size - t * 1.5) * 2) + 1, 1, "#eaf1f8");
  }
}

function bush(ctx: Ctx, cx: number, cy: number) {
  odisc(ctx, cx, cy, 5, 3, "#2d5e3e");
  disc(ctx, cx - 1, cy - 2, 4, 1, "#f2f6fb");
  rect(ctx, cx + 2, cy, 1, 1, "#c0392b");
  rect(ctx, cx - 3, cy + 1, 1, 1, "#c0392b");
}

export function snowman(ctx: Ctx, cx: number, by: number) {
  disc(ctx, cx + 3, by + 1, 8, 2, "rgba(90,110,150,0.3)");
  odisc(ctx, cx, by - 6, 7, 6, "#f7fafd");
  disc(ctx, cx + 2, by - 4, 4, 3, "#dfe8f2");
  odisc(ctx, cx, by - 16, 5, 4, "#f7fafd");
  odisc(ctx, cx, by - 24, 4, 4, "#f7fafd");
  rect(ctx, cx - 2, by - 25, 1, 1, OUT);
  rect(ctx, cx + 1, by - 25, 1, 1, OUT);
  rect(ctx, cx, by - 23, 3, 1, "#e67e22");
  rect(ctx, cx - 4, by - 20, 9, 2, "#c0392b"); // scarf
  rect(ctx, cx + 2, by - 18, 2, 4, "#c0392b");
  rect(ctx, cx - 4, by - 30, 9, 2, OUT); // hat
  rect(ctx, cx - 3, by - 35, 7, 5, "#222");
  rect(ctx, cx - 3, by - 31, 7, 1, "#c0392b");
  rect(ctx, cx, by - 17, 1, 1, OUT);
  rect(ctx, cx, by - 14, 1, 1, OUT);
  rect(ctx, cx - 8, by - 17, 4, 1, "#5a3a22"); // stick arms
  rect(ctx, cx + 5, by - 17, 4, 1, "#5a3a22");
}

function lampPost(ctx: Ctx, x: number, by: number) {
  rect(ctx, x - 1, by - 22, 3, 22, "#222");
  rect(ctx, x - 3, by - 28, 7, 6, "#222");
  rect(ctx, x - 2, by - 27, 5, 4, "#ffe7a3");
  rect(ctx, x - 4, by - 29, 9, 1, "#f4f8fc");
}

/** Snowy ground: base snow, soft drifts, sparkle and shade speckles (art pixels). */
export function snowField(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
  rect(ctx, x0, y0, w, h, SNOW);
  const r = rng(seed);
  const scale = (w * h) / (px(84) * px(80.5));
  for (let i = 0; i < 140 * scale; i++) {
    disc(ctx, x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 6 + Math.floor(r() * 14), 2 + Math.floor(r() * 4), r() < 0.5 ? "#e8eff6" : "#d3dfeb");
  }
  for (let i = 0; i < 2600 * scale; i++) {
    const c = r() < 0.6 ? "#f7fbff" : "#c6d4e3";
    rect(ctx, x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 1, 1, c);
  }
}

function yard(ctx: Ctx) {
  const W = HOUSE_WIDTH, D = HOUSE_DEPTH;
  const x0 = px(-MARGIN), y0 = px(-MARGIN);
  const w = px(W + MARGIN * 2), h = px(D + MARGIN * 2);
  snowField(ctx, x0, y0, w, h, 42);
  const r = rng(43);
  // blue shadow cast by the house along its outside edges
  rect(ctx, px(-1), 0, px(1), px(D), "rgba(110,135,175,0.25)");
  rect(ctx, px(W), px(-2.5), px(1.2), px(D + 2.5), "rgba(110,135,175,0.25)");
  rect(ctx, 0, px(D), px(31.5), px(1.2), "rgba(110,135,175,0.3)");
  rect(ctx, px(31.5), px(35), px(16.5), px(1.2), "rgba(110,135,175,0.3)");

  // shoveled stone path from the front door down to the street
  for (let yy = px(35); yy < px(D + MARGIN); yy += 6) {
    for (let xx = px(35.25); xx < px(38.25); xx += 7) {
      const off = ((yy / 6) % 2) * 3;
      rect(ctx, xx + off, yy, 6, 5, "#8d8f94");
      rect(ctx, xx + off, yy, 6, 1, "#a8abb0");
      if (r() < 0.35) rect(ctx, xx + off + 1, yy + 1, 3, 2, "#eef3f8");
    }
  }
  rect(ctx, px(35.25) - 2, px(35), 2, px(D + MARGIN - 35), "#f4f8fc");
  rect(ctx, px(38.25) + 3, px(35), 2, px(D + MARGIN - 35), "#f4f8fc");
  // footprints wandering across the front yard
  for (let i = 0; i < 18; i++) {
    const fx = px(8) + i * 9, fy = px(49) + Math.round(Math.sin(i * 0.6) * 6);
    rect(ctx, fx, fy + (i % 2) * 3, 2, 3, "#b9c9dc");
  }

  // yard decorations
  pine(ctx, px(4), px(51), 7);
  pine(ctx, px(-3), px(14), 8);
  pine(ctx, px(-4), px(29), 9);
  pine(ctx, px(-5), px(52), 6);
  pine(ctx, px(52), px(10), 8);
  pine(ctx, px(53), px(30), 9);
  pine(ctx, px(44), px(48), 7);
  pine(ctx, px(-2), px(38), 8);
  snowman(ctx, px(19), px(50));
  lampPost(ctx, px(33.8), px(38));
  for (const bx of [32.5, 41, 45]) bush(ctx, px(bx), px(35.9));
}

function rugs(ctx: Ctx) {
  // living room: red & cream holiday rug under the sectional
  rug(ctx, 5.2, 6.2, 9.6, 9.6, "#9e2b2b", "#e9dcc0", "#2f5a3c", "#d9b25c");
  // dining: cream rug under the table and chairs
  rug(ctx, 18.2, 3.4, 13.6, 8.4, "#ece3cf", "#7a5a3c", "#c7b590", "#cdb98e");
  // kitchen runner in front of the sink
  rug(ctx, 38.5, 2.9, 5.5, 1.4, "#3f5f7a", "#2b3f52", "#d8c9a3", "#d8c9a3");
  // office rug under the desk
  rug(ctx, 40.6, 28.1, 6.4, 5.6, "#5b6e5a", "#3e4c3d", "#d8c9a3", "#c9b88f");
  // bath mat
  rug(ctx, 32, 30.6, 1.6, 1.4, "#8fb3c8", "#6d95ad", "#e9f0f4", "#e9f0f4");
  doormat(ctx, 35.6, 33.1, 2.3, 1.2);
  doormat(ctx, 35.6, 35.1, 2.3, 1);
}

/** Darken the floor just below/right of walls for a bit of ambient occlusion. */
function wallShade(ctx: Ctx) {
  for (const s of solids) {
    if (s.kind !== "wall") continue;
    const x = px(s.x), y = px(s.y), w = px(s.x + s.w) - x, h = px(s.y + s.h) - y;
    rect(ctx, x, y + h, w, 3, "rgba(60,35,20,0.16)");
    rect(ctx, x + w, y, 2, h, "rgba(60,35,20,0.12)");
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
  rect(ctx, px(-MARGIN) - 2000, px(-MARGIN) - 2000, cache.width + 4000, cache.height + 4000, SNOW);
  ctx.drawImage(cache, px(-MARGIN), px(-MARGIN));
}
