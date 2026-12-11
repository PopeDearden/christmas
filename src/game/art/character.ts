// Pixel-art characters (player + NPCs), drawn procedurally in code.
//
// Drawn at 16 px/ft: each sprite is a 40x68 pixel grid painted part by part
// (back to front). Every part gets its own 1px dark outline ring, so parts
// layered on top read as separate shapes, and a final pass outlines the whole
// silhouette. Colors use 5-step ramps (light from the upper left, warm
// highlights, purple-ish shadows).
//
// Each (palette, direction, pose) is rendered once into an offscreen canvas
// and cached; drawCharacter just blits it at integer art-pixel coords.
// "left" sprites are mirrored "right" sprites.
import type { CharacterPalette, Direction } from "./types";

export const PLAYER_PALETTE: CharacterPalette = {
  skin: "#f2c9a0", hair: "#6b3f24", shirt: "#c62828", pants: "#2e3b6e", shoes: "#3a2418",
  hat: "#d32f2f", hatStyle: "santa", hairStyle: "short", sweaterPattern: "snowflake",
};

// Sprite canvas: W x H, feet centered at (FOOT_X, FOOT_Y).
const W = 40;
const H = 68;
const FOOT_X = 20;
const FOOT_Y = 64;
/** Walk cycle length (frames). */
const FRAMES = 6;

// ---- color helpers ----

type RGB = [number, number, number];

function rgb(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, to: RGB, t: number): string {
  const [r, g, b] = rgb(hex);
  const m = (a: number, z: number) => Math.round(a + (z - a) * t);
  return "#" + ((1 << 24) | (m(r, to[0]) << 16) | (m(g, to[1]) << 8) | m(b, to[2])).toString(16).slice(1);
}

const dark = (c: string, t = 0.28) => mix(c, [30, 10, 40], t);
const light = (c: string, t = 0.25) => mix(c, [255, 250, 235], t);
const outlineOf = (c: string) => mix(c, [24, 12, 28], 0.72);

/** 5-step ramp: [highlight, light, base, shade, deep shade]. */
type Ramp = [string, string, string, string, string];
const ramp = (c: string): Ramp => [light(c, 0.42), light(c, 0.2), c, dark(c, 0.22), dark(c, 0.42)];

const WHITE = "#f4f1ea";
const EYE = "#2a1a22";
const SHINE = "#ffffff";

/** Deterministic per-pixel noise in [0, 1). */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// ---- pixel grid ----

type Inside = (x: number, y: number) => boolean;
type Paint = (x: number, y: number) => string;

class Pix {
  d: (string | null)[] = new Array(W * H).fill(null);

  put(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < W && y < H) this.d[y * W + x] = c;
  }

  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < W && y < H ? this.d[y * W + x] : null;
  }

  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c);
  }

  /** Fill every pixel where `inside`, with an outline ring of `ol` (null = no ring). */
  shape(inside: Inside, paint: Paint, ol: string | null) {
    if (ol) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (inside(x, y)) continue;
        if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) this.put(x, y, ol);
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y)) this.put(x, y, paint(x, y));
  }

  /** Close the silhouette: empty pixels touching color get that color's outline. */
  outline() {
    const add: [number, number, string][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (this.get(x, y)) continue;
      const n = this.get(x, y + 1) ?? this.get(x, y - 1) ?? this.get(x - 1, y) ?? this.get(x + 1, y);
      if (n) add.push([x, y, outlineOf(n)]);
    }
    for (const [x, y, c] of add) this.put(x, y, c);
  }
}

/** Rounded rectangle, inclusive pixel bounds. */
const rrect = (x0: number, y0: number, x1: number, y1: number, r: number): Inside => (x, y) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.6;
};

/** Ellipse centered on (cx, cy) in pixel-edge coordinates. */
const ell = (cx: number, cy: number, rx: number, ry: number): Inside => (x, y) =>
  ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;

const and = (a: Inside, b: Inside): Inside => (x, y) => a(x, y) && b(x, y);

/** Ramp tone (0..4) for a pixel inside a box lit from the upper left. */
function toneIn(x: number, y: number, x0: number, y0: number, x1: number, y1: number, bias = 0): number {
  const nx = (x + 0.5 - x0) / (x1 + 1 - x0), ny = (y + 0.5 - y0) / (y1 + 1 - y0);
  const s = (0.5 - nx) * 1.1 + (0.5 - ny) * 0.7 + bias;
  return s > 0.55 ? 0 : s > 0.22 ? 1 : s > -0.28 ? 2 : s > -0.52 ? 3 : 4;
}

const clampT = (t: number) => Math.max(0, Math.min(4, t));

// ---- the sprite ----

type View = "down" | "up" | "side";

type Pose = {
  view: View;
  Y: number; // body bob
  sw: number; // walk swing, -1..1
  lift: number; // passing-leg lift for side view
  moving: boolean;
};

function drawSprite(px: Pix, pal: CharacterPalette, view: View, moving: boolean, f: number) {
  const ph = (f / FRAMES) * Math.PI * 2;
  const pose: Pose = {
    view,
    moving,
    Y: moving && f % 3 === 0 ? -1 : 0,
    sw: moving ? Math.sin(ph) : 0,
    lift: moving ? Math.round(Math.abs(Math.cos(ph)) * 1.4) : 0,
  };
  const style = pal.hairStyle ?? "short";
  const { Y } = pose;

  // long hair hangs behind the body (seen from the front or side)
  if (style === "long" && view !== "up") backHair(px, pal, view, Y);
  if (style === "bun" && !pal.hat && view !== "up") bun(px, pal, view, Y);

  if (view === "side") sideBody(px, pal, pose);
  else frontBody(px, pal, pose);

  head(px, pal, view, Y);
  if (style === "long" && view === "up") backHair(px, pal, view, Y);
  if (style === "bun" && !pal.hat && view === "up") bun(px, pal, view, Y);
  drawHat(px, pal, view, Y);
  px.outline();
}

// -- body, front/back views --

function frontBody(px: Pix, pal: CharacterPalette, pose: Pose) {
  const { Y, sw, view } = pose;
  const liftL = Math.max(0, Math.round(sw * 2.4));
  const liftR = Math.max(0, Math.round(-sw * 2.4));
  const pants = ramp(pal.pants), shoes = ramp(pal.shoes);

  for (const [x, lift] of [[13, liftL], [22, liftR]] as const) {
    const bot = 59 - lift;
    px.shape(rrect(x, 46 + Y, x + 5, bot, 1), (i, j) => {
      let t = i === x ? 1 : i >= x + 4 ? 3 : 2;
      if (j >= bot - 1) t = Math.min(4, t + 1); // hem shadow over the shoe
      if (i === x + 2 && j > 50 + Y && j < bot - 2) t = 3; // crease
      return pants[t];
    }, outlineOf(pal.pants));
    const sy = 58 - lift;
    px.shape(rrect(x - 1, sy, x + 6, sy + 5, 2), (i, j) => {
      if (j === sy + 5) return shoes[4]; // sole
      if (view === "down") {
        if (j === sy + 1 && i > x && i < x + 4) return shoes[0]; // toe shine
        if (j <= sy + 2) return shoes[i < x + 3 ? 1 : 2];
        return shoes[i > x + 4 ? 4 : 3];
      }
      return shoes[j <= sy + 1 ? 2 : 3]; // heel from behind
    }, outlineOf(pal.shoes));
    if (view === "down") px.put(x + 2, sy + 2, shoes[3]); // lace
  }

  // sweater
  const sh = ramp(pal.shirt);
  const x0 = 10, x1 = 29, y0 = 34 + Y, y1 = 50 + Y;
  px.shape(rrect(x0, y0, x1, y1, 3), (x, y) => {
    let t = toneIn(x, y, x0, y0, x1, y1);
    if (y >= y1 - 2) t = (x % 2 === 0 ? 3 : 2) + (t > 2 ? 1 : 0); // ribbed hem
    else if (x % 3 === 0 && y % 2 === 0) t++; // knit stitches
    return sh[clampT(t)];
  }, outlineOf(pal.shirt));
  if (view === "down") {
    // collar: ribbed V under the chin
    for (let x = 15; x <= 24; x++) px.put(x, y0 + 1, x % 2 ? sh[3] : sh[4]);
    px.rect(17, y0 + 2, 6, 1, sh[3]);
    px.rect(18, y0 + 3, 4, 1, sh[3]);
  }
  pattern(px, pal, x0, x1, Y, view);

  // arms swing opposite to the legs
  const a = Math.round(sw * 2);
  for (const [x, len, outer] of [[6, a, 0], [29, -a, 1]] as const) {
    const bot = 45 + Y + len;
    px.shape(rrect(x, 35 + Y, x + 4, bot, 2), (i, j) => {
      const edge = outer ? i >= x + 3 : i <= x;
      let t = edge ? (outer ? 3 : 1) : 2;
      if (outer && i === x + 4) t = 4;
      if (j >= bot - 1) t = (i % 2 ? 3 : 2); // cuff ribbing
      else if (i % 3 === 0 && j % 2 === 0) t++;
      return sh[clampT(t)];
    }, outlineOf(pal.shirt));
    hand(px, pal, x, bot + 1);
  }
}

function hand(px: Pix, pal: CharacterPalette, x: number, y: number) {
  const sk = ramp(pal.skin);
  px.shape(rrect(x, y, x + 4, y + 3, 1), (i, j) => sk[j === y + 3 ? 3 : i === x + 4 ? 3 : i === x ? 1 : 2],
    outlineOf(pal.skin));
  px.put(x + 1, y + 1, sk[0]);
}

// -- body, side view (facing right) --

function sideBody(px: Pix, pal: CharacterPalette, pose: Pose) {
  const { Y, sw, lift, moving } = pose;
  const s = Math.round(sw * 4); // leg reach
  const sh = ramp(pal.shirt);

  const leg = (o: number, l: number, tone: number) => {
    const pants = ramp(tone ? dark(pal.pants, 0.3) : pal.pants);
    const shoes = ramp(tone ? dark(pal.shoes, 0.25) : pal.shoes);
    const top = 46 + Y, bot = 59 - l;
    const shift = (y: number) => Math.round((o * (y - top)) / (bot - top));
    px.shape((x, y) => y >= top && y <= bot && x - shift(y) >= 17 && x - shift(y) <= 22, (x, y) => {
      const i = x - shift(y);
      return pants[i === 17 ? 1 : i >= 21 ? 3 : 2];
    }, outlineOf(pants[2]));
    const sx = 16 + o, sy = 58 - l;
    px.shape(rrect(sx, sy, sx + 8, sy + 5, 2), (x, y) => {
      if (y === sy + 5) return shoes[4];
      if (y === sy + 1 && x >= sx + 5) return shoes[0];
      return shoes[y <= sy + 2 ? 1 : x < sx + 2 ? 3 : 2];
    }, outlineOf(shoes[2]));
  };
  // back arm, back leg, then front leg
  arm(px, pal, s, 1, Y);
  leg(-s, moving && sw < 0 ? lift : 0, 1);
  leg(s, moving && sw > 0 ? lift : 0, 0);

  const x0 = 13, x1 = 27, y0 = 34 + Y, y1 = 50 + Y;
  px.shape(rrect(x0, y0, x1, y1, 4), (x, y) => {
    let t = toneIn(x, y, x0, y0, x1, y1);
    if (y >= y1 - 2) t = (x % 2 === 0 ? 3 : 2) + (t > 2 ? 1 : 0);
    else if (x % 3 === 0 && y % 2 === 0) t++;
    return sh[clampT(t)];
  }, outlineOf(pal.shirt));
  pattern(px, pal, x0, x1, Y, "side");
  arm(px, pal, -s, 0, Y);
}

/** Side-view arm hanging from the shoulder, swinging by `o` px at the hand. */
function arm(px: Pix, pal: CharacterPalette, o: number, back: number, Y: number) {
  const sh = ramp(back ? dark(pal.shirt, 0.3) : pal.shirt);
  const top = 35 + Y, bot = 45 + Y;
  const shift = (y: number) => Math.round((o * Math.max(0, y - top)) / (bot - top));
  px.shape((x, y) => y >= top && y <= bot && x - shift(y) >= 18 && x - shift(y) <= 22 &&
    !(y === top && (x - shift(y) === 18 || x - shift(y) === 22)), (x, y) => {
    const i = x - shift(y);
    let t = i === 18 ? 1 : i >= 21 ? 3 : 2;
    if (y >= bot - 1) t = i % 2 ? 3 : 2;
    return sh[t];
  }, outlineOf(sh[2]));
  const hx = 18 + o;
  const sk = ramp(back ? dark(pal.skin, 0.2) : pal.skin);
  px.shape(rrect(hx, bot + 1, hx + 4, bot + 4, 1), (x, y) => sk[y === bot + 4 || x === hx + 4 ? 3 : 2],
    outlineOf(sk[2]));
  px.put(hx + 3, bot + 2, sk[1]);
}

// -- sweater patterns --

function pattern(px: Pix, pal: CharacterPalette, x0: number, x1: number, Y: number, view: View) {
  const pat = pal.sweaterPattern ?? "none";
  if (pat === "none") return;
  const pc = ramp(pal.patternColor ?? WHITE);
  // only recolor sweater pixels (not the outline ring)
  const ol = outlineOf(pal.shirt);
  const yarn = (x: number, y: number, t = 2) => {
    const cur = px.get(x, y);
    if (!cur || cur === ol || x <= x0 || x >= x1) return;
    const tt = x <= x0 + 1 ? t - 1 : x >= x1 - 2 ? t + 1 : t;
    px.put(x, y, pc[clampT(tt)]);
  };
  if (pat === "stripe") {
    for (let x = x0; x <= x1; x++) {
      yarn(x, 38 + Y); yarn(x, 39 + Y, 3);
      yarn(x, 41 + Y + Math.abs((x % 4) - 2));
      yarn(x, 45 + Y); yarn(x, 46 + Y, 3);
    }
    return;
  }
  // snowflake: dotted bands + a big flake on the chest (front only)
  for (let x = x0; x <= x1; x++) {
    yarn(x, 46 + Y);
    if (x % 2 === 0) yarn(x, 45 + Y, 3);
    if (x % 2 === 0) yarn(x, 47 + Y, 3);
  }
  if (view !== "down") {
    for (let x = x0; x <= x1; x += 4) yarn(x + 2, 40 + Y);
    return;
  }
  const cx = 19, cy = 40 + Y;
  for (let k = -4; k <= 4; k++) {
    yarn(cx, cy + k, 1);
    yarn(cx + k, cy, 1);
    if (Math.abs(k) <= 3 && k !== 0) { yarn(cx + k, cy + k); yarn(cx + k, cy - k); }
  }
  for (const [dx, dy] of [[-1, -4], [1, -4], [-1, 4], [1, 4], [-4, -1], [-4, 1], [4, -1], [4, 1]]) yarn(cx + dx, cy + dy);
  px.put(cx, cy, pc[0]);
  for (const x of [12, 26]) { yarn(x, 39 + Y); yarn(x, 41 + Y); yarn(x - 1, 40 + Y); yarn(x + 1, 40 + Y); }
}

// -- head, face and hair --

function head(px: Pix, pal: CharacterPalette, view: View, Y: number) {
  const sk = ramp(pal.skin);
  const sko = outlineOf(pal.skin);
  const style = pal.hairStyle ?? "short";
  const hr = ramp(pal.hair);
  const blush = mix(pal.skin, [235, 90, 110], 0.4);
  const hx0 = view === "side" ? 10 : 8, hx1 = 31, hy0 = 13 + Y, hy1 = 35 + Y;

  // ears (behind the head outline on front/back views)
  if (view !== "side") {
    for (const x of [6, 30]) {
      px.shape(rrect(x, 25 + Y, x + 3, 30 + Y, 1), (i, j) => sk[i === x + 1 || i === x + 2 ? (j > 27 + Y ? 3 : 2) : 2], sko);
    }
  }
  px.shape(rrect(hx0, hy0, hx1, hy1, 8), (x, y) => {
    let t = toneIn(x, y, hx0, hy0, hx1, hy1, 0.15);
    if (t === 0) t = 1;
    if (y >= hy1 - 1) t = Math.max(t, 3); // under the chin
    return sk[t];
  }, sko);

  const browC = dark(pal.beard && style === "bald" ? pal.beard : pal.hair, 0.15);
  if (view === "down") {
    // eyes: lash line, sclera on the outer side, pupil with shine, iris below
    for (const [ex, outer] of [[13, 13], [24, 26]] as const) {
      px.rect(ex, 25 + Y, 3, 1, EYE);
      const pxl = ex === 13 ? 14 : 24;
      px.rect(pxl, 26 + Y, 2, 3, EYE);
      px.put(outer, 26 + Y, WHITE); px.put(outer, 27 + Y, WHITE);
      px.put(pxl, 26 + Y, SHINE);
      px.put(pxl + 1, 28 + Y, "#5b3d36");
      px.put(outer, 28 + Y, sk[3]);
    }
    // brows
    px.rect(13, 22 + Y, 3, 1, browC); px.put(12, 23 + Y, browC);
    px.rect(24, 22 + Y, 3, 1, browC); px.put(27, 23 + Y, browC);
    // nose + smile + blush
    px.put(19, 30 + Y, sk[3]); px.put(20, 30 + Y, sk[3]); px.put(19, 29 + Y, sk[1]);
    const lip = mix(pal.skin, [120, 30, 40], 0.55);
    px.put(17, 32 + Y, lip); px.put(22, 32 + Y, lip);
    px.rect(18, 33 + Y, 4, 1, lip);
    px.rect(19, 34 + Y, 2, 1, mix(pal.skin, [230, 110, 120], 0.35));
    for (const bx of [11, 27]) { px.rect(bx, 30 + Y, 2, 2, blush); px.put(bx, 30 + Y, light(blush, 0.25)); }
  } else if (view === "side") {
    px.rect(25, 25 + Y, 3, 1, EYE);
    px.rect(25, 26 + Y, 2, 3, EYE);
    px.put(27, 26 + Y, WHITE); px.put(27, 27 + Y, WHITE); px.put(27, 28 + Y, sk[3]);
    px.put(25, 26 + Y, SHINE); px.put(26, 28 + Y, "#5b3d36");
    px.rect(25, 22 + Y, 3, 1, browC); px.put(28, 23 + Y, browC);
    // nose sticks out past the face outline
    px.put(32, 27 + Y, sk[2]); px.put(32, 28 + Y, sk[2]); px.put(33, 28 + Y, sk[2]);
    px.put(32, 29 + Y, sk[3]); px.put(33, 29 + Y, sk[3]);
    const lip = mix(pal.skin, [120, 30, 40], 0.55);
    px.rect(28, 32 + Y, 2, 1, lip); px.put(30, 31 + Y, lip); px.put(27, 31 + Y, lip);
    px.rect(25, 30 + Y, 2, 2, blush); px.put(25, 30 + Y, light(blush, 0.25));
  }

  // hair
  const hol = outlineOf(pal.hair);
  if (style === "bald") {
    if (view === "up") {
      px.shape(and(rrect(hx0 + 1, 22 + Y, hx1 - 1, 32 + Y, 6), (_, y) => y >= 27 + Y), (x, y) => hr[y > 30 + Y ? 3 : x % 3 === 0 ? 3 : 1], hol);
    } else {
      const sides = view === "side" ? [[11, 14]] : [[7, 9], [30, 32]];
      for (const [a, b] of sides) px.shape(rrect(a, 23 + Y, b, 30 + Y, 1), (x) => hr[x % 2 === 0 ? 3 : 1], hol);
    }
    px.rect(view === "side" ? 16 : 13, 16 + Y, 3, 1, sk[0]); // scalp shine
    px.put(view === "side" ? 15 : 12, 17 + Y, sk[0]);
  } else {
    hairCap(px, hr, hol, view, Y, style === "long");
  }

  if (view === "side") {
    // ear sits on top of the hair line
    px.shape(rrect(17, 25 + Y, 19, 29 + Y, 1), (x, y) => sk[x === 18 && y > 25 + Y && y < 29 + Y ? 3 : 2], sko);
  }

  if (pal.beard) beard(px, pal, view, Y);
  if (pal.glasses) glasses(px, pal.glasses, view, Y);
}

/** Hair cap over the skull: strand clumps with a bangs fringe and a sheen band. */
function hairCap(px: Pix, hr: Ramp, ol: string, view: View, Y: number, long: boolean) {
  const clump = (x: number) => ((x % 5) + 5) % 5;
  let bottom: (x: number) => number;
  let x0 = 7;
  const x1 = 32;
  if (view === "down") {
    bottom = (x) => {
      if (x <= 9 || x >= 30) return long ? 44 - (x % 2) : 27;
      if (x <= 11 || x >= 28) return long ? 40 : 24;
      return 20 + [0, 1, 2, 2, 1][clump(x)];
    };
  } else if (view === "up") {
    bottom = (x) => (long ? 45 - [0, 1, 2, 1, 0][clump(x)] : 31 - (x <= 9 || x >= 30 ? 3 : [0, 1, 1, 0, 0][clump(x)]));
  } else {
    x0 = 9;
    bottom = (x) => {
      if (x <= 16) return long ? 33 : 31 - (x === 9 ? 2 : 0);
      if (x <= 21) return 24;
      return 20 + [0, 1, 2, 1, 0][clump(x)];
    };
  }
  const top = 10 + Y;
  const cap = rrect(x0, top, x1, 40 + Y, 9);
  px.shape((x, y) => cap(x, y) && y <= bottom(x) + Y, (x, y) => {
    let t = toneIn(x, y, x0, top, x1, top + 22, 0.1);
    const c = clump(x + (view === "up" ? 0 : Math.floor((y - top) / 4)));
    if (c === 0) t--;
    else if (c === 4) t++;
    if (y - top === 4 && (c === 1 || c === 2)) t = 0; // sheen
    if (y - top === 5 && c === 2) t = Math.min(t, 1);
    if (y >= bottom(x) + Y - 1) t++;
    return hr[clampT(t)];
  }, ol);
}

function backHair(px: Pix, pal: CharacterPalette, view: View, Y: number) {
  const hr = ramp(dark(pal.hair, view === "up" ? 0 : 0.12));
  if (view === "up") {
    hairCap(px, ramp(pal.hair), outlineOf(pal.hair), "up", Y, true);
    return;
  }
  const [x0, x1] = view === "side" ? [8, 20] : [6, 33];
  px.shape((x, y) => rrect(x0, 20 + Y, x1, 47 + Y, 5)(x, y) && y <= 46 + Y - ((x % 4) === 0 ? 2 : (x % 4) === 2 ? 0 : 1),
    (x, y) => hr[clampT((x % 3 === 0 ? 3 : 2) + (y > 42 + Y ? 1 : 0))], outlineOf(pal.hair));
}

function bun(px: Pix, pal: CharacterPalette, view: View, Y: number) {
  const hr = ramp(pal.hair);
  const [cx, cy] = view === "side" ? [12, 12 + Y] : view === "up" ? [20, 13 + Y] : [20, 9 + Y];
  px.shape(ell(cx, cy, 5.5, 5), (x, y) => {
    const t = toneIn(x, y, cx - 5, cy - 5, cx + 5, cy + 5);
    return hr[clampT(t + ((x + y) % 4 === 0 ? 1 : 0))];
  }, outlineOf(pal.hair));
  px.put(cx - 2, cy - 3, hr[0]); px.put(cx - 1, cy - 3, hr[0]);
}

function beard(px: Pix, pal: CharacterPalette, view: View, Y: number) {
  const b = ramp(pal.beard!);
  const curly = (x: number, y: number, x0: number, x1: number) => {
    let t = toneIn(x, y, x0, 28 + Y, x1, 42 + Y, 0.1);
    const h = hash(x >> 1, y >> 1);
    if (h < 0.25) t--;
    else if (h > 0.8) t++;
    return b[clampT(t)];
  };
  const ol = outlineOf(pal.beard!);
  const lip = mix(pal.skin, [120, 30, 40], 0.6);
  if (view === "down") {
    px.shape((x, y) => rrect(8, 27 + Y, 31, 42 + Y, 8)(x, y) && (y >= 31 + Y || x <= 10 || x >= 29),
      (x, y) => curly(x, y, 8, 31), ol);
    px.rect(18, 34 + Y, 4, 1, lip); // mouth peeks through
    px.shape(rrect(15, 31 + Y, 24, 32 + Y, 1), (x) => b[x < 19 ? 1 : 2], ol); // mustache
  } else if (view === "side") {
    px.shape((x, y) => rrect(17, 27 + Y, 32, 42 + Y, 7)(x, y) && (y >= 31 + Y || x <= 21),
      (x, y) => curly(x, y, 17, 32), ol);
    px.rect(28, 34 + Y, 3, 1, lip);
    px.shape(rrect(26, 31 + Y, 32, 32 + Y, 1), (x) => b[x < 29 ? 1 : 2], ol);
  }
}

function glasses(px: Pix, gc: string, view: View, Y: number) {
  const frame = (x0: number, x1: number) => {
    for (let x = x0; x <= x1; x++) { px.put(x, 24 + Y, gc); px.put(x, 29 + Y, gc); }
    for (let y = 24; y <= 29; y++) { px.put(x0, y + Y, gc); px.put(x1, y + Y, gc); }
    px.put(x0 + 1, 25 + Y, light(gc, 0.6));
  };
  if (view === "down") {
    frame(12, 17); frame(22, 27);
    px.rect(18, 26 + Y, 4, 1, gc);
    px.rect(8, 26 + Y, 4, 1, gc); px.rect(28, 26 + Y, 4, 1, gc);
  } else if (view === "side") {
    frame(24, 29);
    px.rect(19, 26 + Y, 5, 1, gc);
  }
}

// -- hats --

function drawHat(px: Pix, pal: CharacterPalette, view: View, Y: number) {
  if (!pal.hat) return;
  const hc = ramp(pal.hat);
  const hol = outlineOf(pal.hat);
  const fur = ramp(WHITE);
  const furOl = "#8a8494";
  const fluffy = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => {
    let t = toneIn(x, y, x0, y0, x1, y1, 0.2);
    const h = hash(x >> 1, (y + 1) >> 1);
    if (h < 0.3) t--;
    else if (h > 0.75) t++;
    return fur[clampT(Math.min(t, 3))];
  };
  const [bx0, bx1] = view === "side" ? [8, 33] : [6, 33];

  if ((pal.hatStyle ?? "santa") === "beanie") {
    px.shape(rrect(bx0 + 2, 7 + Y, bx1 - 2, 22 + Y, 9), (x, y) => {
      let t = toneIn(x, y, bx0 + 2, 7 + Y, bx1 - 2, 20 + Y);
      if (x % 2 === 0) t++; // knit ribs
      return hc[clampT(t)];
    }, hol);
    px.shape(rrect(bx0 + 1, 16 + Y, bx1 - 1, 22 + Y, 2), (x, y) => {
      let t = toneIn(x, y, bx0 + 1, 16 + Y, bx1 - 1, 22 + Y) + 1;
      if (x % 2 === 0) t++;
      if (y === 16 + Y) t--;
      return hc[clampT(t)];
    }, hol);
    const pcx = view === "side" ? 19 : 20;
    px.shape(ell(pcx, 6 + Y, 4, 3.5), (x, y) => fluffy(x, y, pcx - 4, 2 + Y, pcx + 4, 10 + Y), furOl);
    return;
  }

  // Santa hat: cone flopping to one side (toward the back in side view), fur band, pompom.
  const flip = view === "side" ? -1 : 1;
  const fx = (x: number) => (flip === 1 ? x : 40 - x);
  const cone: Inside = (x, y) => {
    const r = y - Y;
    if (r < 5 || r > 18) return false;
    const hw = 2.5 + (r - 5) * 0.8;
    const cx = 20 + flip * (17 - r) * 0.7;
    return x + 0.5 >= cx - hw && x + 0.5 <= cx + hw;
  };
  const flop = ell(fx(29.5), 9 + Y, 3.2, 3.6);
  const pomCx = fx(31.5);
  px.shape(flop, (x, y) => hc[toneIn(x, y, fx(27), 6 + Y, fx(32), 12 + Y) >= 2 ? 3 : 2], hol);
  px.shape(cone, (x, y) => {
    let t = toneIn(x, y, 7, 5 + Y, 33, 18 + Y, 0.1);
    // soft fold running down the cone
    const r = y - Y;
    const fold = Math.round(20 + flip * (17 - r) * 0.7 + flip * (r - 5) * 0.3);
    if (x === fold) t++;
    if (x === fold - flip) t = Math.max(0, t - 1);
    return hc[clampT(t)];
  }, hol);
  px.shape(ell(pomCx, 13 + Y, 3.6, 3.4), (x, y) => fluffy(x, y, pomCx - 4, 9 + Y, pomCx + 4, 17 + Y), furOl);
  px.shape(rrect(bx0, 16 + Y, bx1, 22 + Y, 3), (x, y) => fluffy(x, y, bx0, 16 + Y, bx1, 22 + Y), furOl);
}

// ---- cache + public API ----

const cache = new Map<string, HTMLCanvasElement>();

function makeCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return [c, c.getContext("2d")!];
}

function render(pal: CharacterPalette, view: View, moving: boolean, f: number): HTMLCanvasElement {
  const px = new Pix();
  drawSprite(px, pal, view, moving, f);
  const [c, g] = makeCanvas();
  // soft oval shadow under the feet
  g.fillStyle = "rgba(30,15,40,0.26)";
  for (let y = -3; y <= 2; y++) {
    const hw = Math.round(11 * Math.sqrt(1 - (y / 3.4) ** 2));
    g.fillRect(FOOT_X - hw, FOOT_Y + y, hw * 2, 1);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const col = px.d[y * W + x];
    if (!col) continue;
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

function getSprite(pal: CharacterPalette, dir: Direction, moving: boolean, f: number): HTMLCanvasElement {
  const key = `${JSON.stringify(pal)}|${dir}|${moving ? f : "idle"}`;
  let s = cache.get(key);
  if (s) return s;
  if (dir === "left") {
    const [c, g] = makeCanvas();
    g.scale(-1, 1);
    g.drawImage(getSprite(pal, "right", moving, f), -W, 0);
    s = c;
  } else {
    s = render(pal, dir === "right" ? "side" : dir, moving, f);
  }
  cache.set(key, s);
  return s;
}

/**
 * Draw a character standing with feet centered at (x, y) in art pixels.
 * walkFrame: 0 when standing still; increases while walking (one frame per
 * unit, FRAMES frames per stride).
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  dir: Direction, walkFrame: number, palette: CharacterPalette,
) {
  const moving = walkFrame > 0;
  const f = ((Math.floor(walkFrame) % FRAMES) + FRAMES) % FRAMES;
  ctx.drawImage(getSprite(palette, dir, moving, f), Math.round(x) - FOOT_X, Math.round(y) - FOOT_Y);
}
