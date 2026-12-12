// Pixel-art characters (player + NPCs), drawn procedurally in code.
//
// Each (palette, direction, pose) is rendered once into a tiny offscreen
// canvas and cached; drawCharacter just blits it at integer art-pixel coords.
// "left" sprites are mirrored "right" sprites.
import type { CharacterPalette, Direction } from "./types";

export const PLAYER_PALETTE: CharacterPalette = {
  skin: "#f2c9a0", hair: "#6b3f24", shirt: "#c62828", pants: "#2e3b6e", shoes: "#3a2418",
  hat: "#d32f2f", hatStyle: "santa", hairStyle: "short", sweaterPattern: "snowflake",
};

// Sprite canvas: SPRITE_W x SPRITE_H, feet centered at (FOOT_X, FOOT_Y).
const SPRITE_W = 20;
const SPRITE_H = 34;
const FOOT_X = 10;
const FOOT_Y = 32;

// ---- color helpers ----

function rgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, to: [number, number, number], t: number): string {
  const [r, g, b] = rgb(hex);
  const m = (a: number, z: number) => Math.round(a + (z - a) * t);
  return `rgb(${m(r, to[0])},${m(g, to[1])},${m(b, to[2])})`;
}

const dark = (c: string, t = 0.28) => mix(c, [30, 10, 40], t);
const light = (c: string, t = 0.25) => mix(c, [255, 250, 235], t);
const outlineOf = (c: string) => mix(c, [24, 12, 28], 0.72);

const WHITE = "#f4f1ea";
const EYE = "#2a1a22";

// ---- sprite painter ----

type Painter = {
  p: (x: number, y: number, w: number, h: number, c: string) => void;
  /** Rect with rounded 1px outline and simple 3-tone shading. */
  blob: (x: number, y: number, w: number, h: number, c: string, shade?: boolean) => void;
  /** Arbitrary silhouette given as [x, y, w] rows, outlined and shaded. */
  shape: (rows: [number, number, number][], c: string) => void;
};

function painter(g: CanvasRenderingContext2D): Painter {
  const p = (x: number, y: number, w: number, h: number, c: string) => {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const shape = (rows: [number, number, number][], c: string) => {
    const o = outlineOf(c);
    for (const [x, y, w] of rows) {
      p(x - 1, y, w + 2, 1, o);
      p(x, y - 1, w, 3, o);
    }
    for (const [x, y, w] of rows) {
      p(x, y, w, 1, c);
      if (w > 2) {
        p(x, y, 1, 1, light(c));
        p(x + w - 1, y, 1, 1, dark(c));
      }
    }
  };
  const blob = (x: number, y: number, w: number, h: number, c: string, shade = true) => {
    const o = outlineOf(c);
    p(x, y - 1, w, 1, o);
    p(x, y + h, w, 1, o);
    p(x - 1, y, 1, h, o);
    p(x + w, y, 1, h, o);
    p(x, y, w, h, c);
    if (shade && w > 2 && h > 2) {
      p(x + w - 1, y, 1, h, dark(c));
      p(x, y + h - 1, w, 1, dark(c));
      p(x, y, w - 1, 1, light(c));
    }
  };
  return { p, blob, shape };
}

type View = "down" | "up" | "side";

/** Hat drawn over the head. Head top is at row 7 + Y. */
function drawHat(pt: Painter, pal: CharacterPalette, Y: number, view: View) {
  if (!pal.hat) return;
  const { p, blob, shape } = pt;
  if ((pal.hatStyle ?? "santa") === "beanie") {
    blob(4, 3 + Y, 12, 4, pal.hat);
    blob(3, 6 + Y, 14, 2, dark(pal.hat, 0.2));
    for (let i = 0; i < 14; i += 2) p(3 + i, 6 + Y, 1, 2, dark(pal.hat, 0.35));
    blob(9, 1 + Y, 2, 2, WHITE, false);
    return;
  }
  // Santa hat: cone flopping toward the back (right in side view), pompom, fur band.
  const flop = view === "side" ? -1 : 1;
  const cx = (x: number, w: number) => (flop === 1 ? x : SPRITE_W - x - w);
  shape([
    [cx(11, 4), 1 + Y, 4],
    [cx(8, 7), 2 + Y, 7],
    [cx(6, 9), 3 + Y, 9],
    [cx(5, 10), 4 + Y, 10],
    [cx(4, 12), 5 + Y, 12],
  ], pal.hat);
  shape([[cx(15, 2), 2 + Y, 2], [cx(16, 1), 3 + Y, 1]], pal.hat);
  blob(cx(16, 2), 3 + Y, 2, 2, WHITE, false);
  p(cx(16, 1), 3 + Y, 1, 1, "#ffffff");
  blob(3, 6 + Y, 14, 2, WHITE, false);
  p(3, 7 + Y, 14, 1, "#d9d4cc");
  for (let i = 1; i < 14; i += 3) p(3 + i, 6 + Y, 1, 1, "#ffffff");
}

function drawSprite(g: CanvasRenderingContext2D, pal: CharacterPalette, view: View, moving: boolean, f: number) {
  const pt = painter(g);
  const { p, blob } = pt;
  const Y = moving && f % 2 === 1 ? -1 : 0; // body bob on passing frames
  const style = pal.hairStyle ?? "short";
  const hatOn = !!pal.hat;
  const blush = mix(pal.skin, [235, 90, 110], 0.35);

  // soft shadow
  const sh = "rgba(30,15,40,0.28)";
  p(5, 30, 10, 3, sh);
  p(3, 31, 14, 1, sh);

  // long hair behind the body
  if (style === "long") {
    if (view === "side") blob(4, 10 + Y, 6, 10, dark(pal.hair, 0.15));
    else blob(3, 10 + Y, 14, 10, dark(pal.hair, 0.15));
  }

  if (view === "side") {
    const s = moving ? [2, 0, -2, 0][f] : 0;
    const swing = -s / 2;
    // back arm, back leg (darker), then front
    blob(9 - swing, 19 + Y, 2, 5, dark(pal.shirt, 0.3), false);
    blob(9 - swing, 24 + Y, 2, 1, dark(pal.skin, 0.2), false);
    blob(8 - s, 24 + Y, 3, 6 - Y - (s < 0 ? 1 : 0), dark(pal.pants, 0.25), false);
    blob(8 - s, 30 - (s < 0 ? 1 : 0), 4, 2, dark(pal.shoes, 0.2), false);
    blob(8 + s, 24 + Y, 3, 6 - Y, pal.pants, false);
    blob(8 + s, 30, 4, 2, pal.shoes, false);
    p(8 + s, 30, 3, 1, light(pal.shoes, 0.2));
    blob(6, 18 + Y, 8, 7, pal.shirt);
    p(6, 24 + Y, 8, 1, pal.pants);
    drawPattern(pt, pal, 6, 8, Y, "side");
    blob(9 + swing, 19 + Y, 2, 5, pal.shirt, false);
    p(10 + swing, 19 + Y, 1, 5, dark(pal.shirt));
    blob(9 + swing, 24 + Y, 2, 1, pal.skin, false);
  } else {
    const a = moving ? [1, 0, -1, 0][f] : 0;
    const liftL = a > 0 ? 1 : 0;
    const liftR = a < 0 ? 1 : 0;
    blob(6, 24 + Y, 3, 6 - Y - liftL, pal.pants, false);
    blob(11, 24 + Y, 3, 6 - Y - liftR, pal.pants, false);
    p(8, 24 + Y, 1, 6 - Y - liftL, dark(pal.pants));
    p(13, 24 + Y, 1, 6 - Y - liftR, dark(pal.pants));
    blob(5, 30 - liftL, 4, 2, pal.shoes, false);
    blob(11, 30 - liftR, 4, 2, pal.shoes, false);
    p(5, 30 - liftL, 3, 1, light(pal.shoes, 0.2));
    p(11, 30 - liftR, 3, 1, light(pal.shoes, 0.2));
    blob(5, 18 + Y, 10, 7, pal.shirt);
    p(5, 24 + Y, 10, 1, pal.pants);
    if (view === "down") p(8, 18 + Y, 4, 1, dark(pal.shirt, 0.35)); // neckline
    drawPattern(pt, pal, 5, 10, Y, view);
    // arms swing: one forward (shorter), one back
    const armL = 5 + (a > 0 ? -1 : a < 0 ? 1 : 0);
    const armR = 5 + (a < 0 ? -1 : a > 0 ? 1 : 0);
    blob(3, 19 + Y, 2, armL, pal.shirt, false);
    p(3, 19 + Y, 1, armL, light(pal.shirt, 0.15));
    blob(3, 19 + Y + armL, 2, 1, pal.skin, false);
    blob(15, 19 + Y, 2, armR, pal.shirt, false);
    p(16, 19 + Y, 1, armR, dark(pal.shirt));
    blob(15, 19 + Y + armR, 2, 1, pal.skin, false);
  }

  // head
  blob(4, 7 + Y, 12, 11, pal.skin);
  p(5, 16 + Y, 10, 1, dark(pal.skin, 0.12));

  const hr = pal.hair;
  const hl = light(hr, 0.22);
  if (view === "down") {
    // face
    p(7, 12 + Y, 1, 2, EYE);
    p(12, 12 + Y, 1, 2, EYE);
    p(7, 12 + Y, 1, 1, "#4a3a48");
    p(12, 12 + Y, 1, 1, "#4a3a48");
    p(5, 14 + Y, 2, 1, blush);
    p(13, 14 + Y, 2, 1, blush);
    p(9, 15 + Y, 2, 1, dark(pal.skin, 0.4));
    if (style === "curly") { p(8, 15 + Y, 1, 1, dark(pal.skin, 0.4)); p(11, 15 + Y, 1, 1, dark(pal.skin, 0.4)); p(11, 14 + Y, 1, 1, dark(pal.skin, 0.4)); } // lopsided grin
    if (pal.freckles) {
      const fr = dark(pal.skin, 0.25);
      for (const [fx, fy] of [[6, 13], [8, 14], [11, 14], [13, 13], [9, 13], [10, 14]]) p(fx, fy + Y, 1, 1, fr);
    }
    if (pal.beard) {
      blob(5, 14 + Y, 10, 4, pal.beard, false);
      p(6, 17 + Y, 8, 1, pal.beard);
      p(7, 18 + Y, 6, 1, pal.beard);
      p(13, 14 + Y, 2, 4, dark(pal.beard, 0.15));
      p(9, 15 + Y, 2, 1, dark(pal.skin, 0.5));
    }
    if (pal.glasses) {
      const gc = pal.glasses;
      for (const gx of [6, 11]) {
        p(gx, 11 + Y, 3, 1, gc); p(gx, 13 + Y, 3, 1, gc);
        p(gx, 11 + Y, 1, 3, gc); p(gx + 2, 11 + Y, 1, 3, gc);
      }
      p(9, 12 + Y, 2, 1, gc);
    }
    if (style !== "bald") {
      blob(4, 6 + Y, 12, 4, hr);
      p(6, 6 + Y, 4, 1, hl);
      // bangs
      p(4, 10 + Y, 3, 1, hr); p(8, 10 + Y, 2, 1, hr); p(12, 10 + Y, 4, 1, hr);
      p(4, 10 + Y, 1, style === "long" ? 8 : 4, hr);
      p(15, 10 + Y, 1, style === "long" ? 8 : 4, dark(hr, 0.15));
      if (style === "long") { p(5, 10 + Y, 1, 6, hr); p(14, 10 + Y, 1, 6, dark(hr, 0.15)); }
    } else {
      p(4, 10 + Y, 1, 4, hr); p(15, 10 + Y, 1, 4, hr);
    }
  } else if (view === "up") {
    if (style !== "bald") {
      blob(4, 6 + Y, 12, style === "long" ? 12 : 10, hr);
      p(6, 7 + Y, 6, 1, hl);
      p(5, 9 + Y, 1, 4, hl);
      for (let i = 6; i < 15; i += 3) p(i, 11 + Y, 1, 4, dark(hr, 0.15));
    } else {
      p(4, 11 + Y, 12, 3, hr);
    }
  } else {
    // side (facing right): ear at x8-9, eye x13, nose x16
    p(13, 12 + Y, 1, 2, EYE);
    p(13, 12 + Y, 1, 1, "#4a3a48");
    p(13, 15 + Y, 2, 1, blush);
    p(16, 13 + Y, 1, 1, pal.skin); // nose
    p(17, 13 + Y, 1, 1, outlineOf(pal.skin));
    p(14, 16 + Y, 2, 1, dark(pal.skin, 0.35));
    // ear
    p(7, 12 + Y, 1, 3, outlineOf(pal.skin));
    p(8, 12 + Y, 2, 3, pal.skin);
    p(8, 13 + Y, 1, 1, dark(pal.skin, 0.3));
    if (style !== "bald") {
      // rounded cap wrapping the back/top of the skull, falling behind the ear
      const rows: [number, number, number][] = [
        [6, 6 + Y, 7], [5, 7 + Y, 10], [4, 8 + Y, 12], [4, 9 + Y, 11],
        [4, 10 + Y, 6], [4, 11 + Y, 4], [4, 12 + Y, 3], [4, 13 + Y, 3], [4, 14 + Y, 2],
      ];
      if (style === "long") for (let r = 15; r <= 19; r++) rows.push([4, r + Y, r < 18 ? 4 : 3]);
      pt.shape(rows, hr);
      p(7, 6 + Y, 4, 1, hl);
      p(5, 7 + Y, 1, 1, hl); p(6, 7 + Y, 6, 1, light(hr, 0.12));
      const last = rows[rows.length - 1][1];
      p(4, last - 2, 3, 3, dark(hr, 0.22)); // darker underside at the nape
      p(10, 10 + Y, 1, 1, dark(hr, 0.22));
      p(14, 9 + Y, 1, 1, dark(hr, 0.15)); // fringe tip
    } else {
      // thin fringe around the back of the head
      p(4, 11 + Y, 1, 4, dark(hr, 0.3));
      p(5, 12 + Y, 1, 3, hr);
      p(6, 14 + Y, 1, 1, hr);
    }
    if (pal.beard) {
      blob(10, 14 + Y, 6, 4, pal.beard, false);
      p(11, 18 + Y, 4, 1, pal.beard);
      p(16, 14 + Y, 1, 1, pal.beard);
      p(9, 12 + Y, 1, 2, pal.beard); // sideburn in front of ear
    }
    if (pal.glasses) {
      const gc = pal.glasses;
      p(12, 11 + Y, 3, 1, gc); p(12, 13 + Y, 3, 1, gc);
      p(12, 11 + Y, 1, 3, gc); p(14, 11 + Y, 1, 3, gc);
      p(10, 12 + Y, 2, 1, gc);
    }
  }

  if (style === "bun" && !hatOn) {
    const bx = view === "side" ? 4 : 8;
    blob(bx, (view === "side" ? 3 : 2) + Y, 4, 4, pal.hair);
    p(bx + 1, 3 + Y, 1, 1, hl);
  }

  // curly hair: a mop of round curls piled on top, poking out at the sides
  if (style === "curly") {
    const hd = dark(pal.hair, 0.22), hl2 = light(pal.hair, 0.28);
    const curls: [number, number][] = view === "side"
      ? [[5, 5], [8, 4], [11, 4], [14, 5], [4, 8], [16, 8], [5, 11]]
      : [[4, 6], [7, 4], [10, 3], [13, 4], [15, 6], [3, 9], [16, 9], [6, 7], [11, 6]];
    for (const [cx, cy] of curls) {
      p(cx, cy + Y, 3, 3, outlineOf(pal.hair));
      p(cx, cy + Y + 1, 3, 1, pal.hair);
      p(cx + 1, cy + Y, 1, 3, pal.hair);
      p(cx + 1, cy + Y + 1, 1, 1, hl2);
      p(cx + 2, cy + Y + 2, 1, 1, hd);
    }
    if (view === "down") { p(6, 10 + Y, 2, 1, pal.hair); p(10, 10 + Y, 2, 1, pal.hair); p(12, 11 + Y, 1, 1, hd); } // curls over the forehead
  }
  drawHat(pt, pal, Y, view);
}

function drawPattern(pt: Painter, pal: CharacterPalette, x: number, w: number, Y: number, view: View) {
  const pat = pal.sweaterPattern ?? "none";
  if (pat === "none") return;
  const c = pal.patternColor ?? WHITE;
  if (pat === "stripe") {
    pt.p(x, 20 + Y, w, 1, c);
    for (let i = 1; i < w; i += 2) pt.p(x + i, 21 + Y, 1, 1, c);
    pt.p(x, 22 + Y, w, 1, c);
  } else if (pat === "snowflake") {
    pt.p(x, 23 + Y, w, 1, c);
    if (view === "up") return;
    const cx = x + w / 2;
    pt.p(cx, 19 + Y, 1, 3, c);
    pt.p(cx - 1, 20 + Y, 3, 1, c);
    pt.p(cx, 20 + Y, 1, 1, light(pal.shirt, 0.1));
    pt.p(cx - 2, 19 + Y, 1, 1, c); pt.p(cx + 2, 19 + Y, 1, 1, c);
    pt.p(cx - 2, 21 + Y, 1, 1, c); pt.p(cx + 2, 21 + Y, 1, 1, c);
  }
}

// ---- cache + public API ----

const cache = new Map<string, HTMLCanvasElement>();

function makeCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = SPRITE_W;
  c.height = SPRITE_H;
  return [c, c.getContext("2d")!];
}

function getSprite(pal: CharacterPalette, dir: Direction, moving: boolean, f: number): HTMLCanvasElement {
  const key = `${JSON.stringify(pal)}|${dir}|${moving ? f : "idle"}`;
  let s = cache.get(key);
  if (s) return s;
  const [c, g] = makeCanvas();
  if (dir === "left") {
    g.scale(-1, 1);
    g.drawImage(getSprite(pal, "right", moving, f), -SPRITE_W, 0);
  } else {
    drawSprite(g, pal, dir === "right" ? "side" : dir, moving, f);
  }
  s = c;
  cache.set(key, s);
  return s;
}

/**
 * Draw a character standing with feet centered at (x, y) in art pixels.
 * walkFrame: 0 when standing still; increases while walking (one step per unit).
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  dir: Direction, walkFrame: number, palette: CharacterPalette,
) {
  const moving = walkFrame > 0;
  const f = ((Math.floor(walkFrame) % 4) + 4) % 4;
  ctx.drawImage(getSprite(palette, dir, moving, f), Math.round(x) - FOOT_X, Math.round(y) - FOOT_Y);
}
