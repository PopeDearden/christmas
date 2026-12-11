// A big friendly Sasquatch in a Santa hat, wandering the garage. Decorative only.
//
// Built as a shape mask (cone head, huge shoulders, long arms pinned at the
// shoulder, thick legs), then given a shaggy, ragged fur edge, shading, streaks
// and an outline. Each pose is rendered once to an offscreen canvas and cached.
import { hash } from "./draw";

const W = 44;
const H = 70;
const FOOT_X = 22;
const FOOT_Y = 66;

const OUTLINE = "#1e110b";
const FUR = ["#a5713f", "#86572f", "#6b4222", "#523016", "#3c210e"]; // light -> dark
const FACE = ["#5a3a28", "#432a1c"];
const HAT = ["#e0383b", "#b8262a", "#8e1b1f"];
const WHITE = ["#f6f3ec", "#d9d3c7"];

type Mask = Uint8Array; // 0 empty, 1 fur (front), 2 fur (back limbs, darker)

function ellipse(m: Mask, cx: number, cy: number, rx: number, ry: number, v = 1) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) m[y * W + x] = v;
    }
  }
}

/** Thick limb from (x1,y1) to (x2,y2): a run of discs. */
function limb(m: Mask, x1: number, y1: number, x2: number, y2: number, r1: number, r2: number, v = 1) {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = r1 + (r2 - r1) * t;
    ellipse(m, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r, r, v);
  }
}

type Pose = { step: number; bob: number; arm: number; lean: number; glance: boolean; front: boolean };

/** Body parts as separate layers (back to front) so each gets its own outline. */
/** Standing square to the camera: symmetric, arms hanging at his sides. */
function buildFront(): Mask[] {
  const legs = new Uint8Array(W * H), body = new Uint8Array(W * H), arms = new Uint8Array(W * H);
  const hipY = 44, shY = 24;
  limb(legs, 17, hipY, 16, 62, 4.4, 3.8);
  limb(legs, 27, hipY, 28, 62, 4.4, 3.8);
  ellipse(legs, 15, 63.5, 5, 2.3);
  ellipse(legs, 29, 63.5, 5, 2.3);
  ellipse(body, 22, shY + 4, 14, 7); // huge shoulders
  ellipse(body, 22, shY + 12, 10.5, 10);
  ellipse(body, 22, hipY - 2, 9, 6);
  ellipse(body, 22, shY - 4, 6.5, 6.5); // head
  limb(body, 22, shY - 6, 22, shY - 14, 5, 1.5); // crest
  limb(arms, 9, shY + 3, 7, shY + 28, 3.8, 3.2);
  limb(arms, 35, shY + 3, 37, shY + 28, 3.8, 3.2);
  return [legs, body, arms];
}

function build(p: Pose): Mask[] {
  if (p.front) return buildFront();
  const back = new Uint8Array(W * H), leg = new Uint8Array(W * H);
  const body = new Uint8Array(W * H), arm = new Uint8Array(W * H);
  const by = 2 + p.bob; // whole body offset (bob)
  const hipY = 42 + by, shY = 22 + by;
  const lean = p.lean;

  // far leg and far arm (drawn darker, behind everything)
  limb(back, 19, hipY, 19 - p.step * 5, 62, 4.2, 3.6, 2);
  ellipse(back, 19 - p.step * 5 + 1, 63.5, 5, 2.2, 2);
  limb(back, 13 + lean, shY + 3, 12 + lean - p.arm * 6, shY + 27, 3.4, 3, 2);

  // near leg + big flat foot
  limb(leg, 25, hipY, 25 + p.step * 5, 62, 4.6, 3.8);
  ellipse(leg, 25 + p.step * 5 + 1.5, 63.5, 5.5, 2.4);

  // torso: huge shoulders tapering to the hips, hunched forward
  ellipse(body, 22 + lean, shY + 4, 12, 7);
  ellipse(body, 22 + lean / 2, shY + 12, 10, 10);
  ellipse(body, 22, hipY - 2, 8.5, 6);
  // head: low, no neck, cone with a crest, pushed forward
  ellipse(body, 24 + lean, shY - 4, 6.5, 6.5);
  limb(body, 23 + lean, shY - 6, 21 + lean, shY - 14, 5, 1.5);

  // near arm, pinned at the shoulder, hand down by the knee
  limb(arm, 30 + lean, shY + 3, 31 + lean + p.arm * 6, shY + 28, 3.8, 3.2);
  return [back, leg, body, arm];
}

/** Shaggy edge, outline, shading and strands for one body part. */
function furLayer(m: Mask, seed: number, put: (x: number, y: number, c: string) => void) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : m[y * W + x]);
  // ragged fur edge: knock out some edge pixels and sprout some tufts
  const shaggy = new Uint8Array(m);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = at(x, y);
      const edge = v && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1));
      if (edge && y < FOOT_Y - 3 && hash(x * 7 + y * 13 + seed) < 0.25) shaggy[y * W + x] = 0;
      if (!v && y < FOOT_Y - 4) {
        const nb = at(x - 1, y) || at(x + 1, y) || at(x, y - 1);
        if (nb && hash(x * 31 + y * 17 + seed) < 0.18) shaggy[y * W + x] = nb;
      }
    }
  }
  const s = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : shaggy[y * W + x]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!s(x, y) && (s(x - 1, y) || s(x + 1, y) || s(x, y - 1) || s(x, y + 1))) put(x, y, OUTLINE);
    }
  }
  // lit from the upper left, with dark vertical strands
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = s(x, y);
      if (!v) continue;
      let k = 1;
      if (!s(x - 1, y) || !s(x, y - 1)) k = 0;
      if (!s(x + 1, y) || !s(x, y + 1)) k = 3;
      if (k === 1 && hash(x * 3.1 + seed) < 0.3 && hash(x * 5 + Math.floor(y / 3)) < 0.75) k = 2;
      if (k === 1 && hash(x * 11 + y * 7) < 0.06) k = 0;
      if (v === 2) k = Math.min(4, k + 1);
      put(x, y, FUR[k]);
    }
  }
}

/** Classic TV-style pixelated mosaic over his... area. */
function censor(box: (x: number, y: number, w: number, h: number, c: string) => void) {
  const cx = 14, cy = 42;
  const tones = ["#c9a07a", "#8a5a34", "#e3c49b", "#6b4222", "#b48a62"];
  box(cx - 1, cy - 1, 18, 14, OUTLINE);
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 4; x++) box(cx + x * 4, cy + y * 4, 4, 4, tones[(x * 3 + y * 2) % tones.length]);
  }
}

function render(p: Pose): HTMLCanvasElement {
  const layers = build(p);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const put = (x: number, y: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  const box = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };

  // shadow
  box(FOOT_X - 12, FOOT_Y - 1, 24, 3, "rgba(30,20,10,0.28)");

  layers.forEach((m, li) => {
    furLayer(m, li * 101, put);
    if (p.front && li === 1) censor(box); // facing us: over the hips, under the arms
  });

  // face: dark leathery patch, heavy brow, deep-set eyes
  const by = 2 + p.bob, lean = p.lean;
  const fy = 22 + by - 7;
  if (p.glance || p.front) {
    const fx = p.front ? 19 : 21 + lean;
    box(fx - 1, fy - 1, 9, 9, OUTLINE);
    box(fx, fy, 7, 7, FACE[0]);
    box(fx - 1, fy, 9, 2, FUR[3]); // brow ridge
    put(fx + 1, fy + 2, "#f0d9a0");
    put(fx + 5, fy + 2, "#f0d9a0");
    box(fx + 2, fy + 4, 3, 1, FACE[1]); // nose
    box(fx + 1, fy + 6, 5, 1, "#2a160c"); // mouth
  } else {
    const fx = 26 + lean;
    box(fx - 1, fy - 1, 7, 9, OUTLINE);
    box(fx, fy, 6, 7, FACE[0]);
    box(fx - 1, fy, 7, 2, FUR[3]); // brow ridge jutting out
    put(fx + 3, fy + 2, "#f0d9a0"); // eye glint under the brow
    box(fx + 4, fy + 3, 2, 2, FACE[1]); // flat nose
    put(fx + 6, fy + 4, OUTLINE);
    box(fx + 2, fy + 6, 4, 1, "#2a160c"); // mouth
  }

  // Santa hat perched on the crest, flopping backwards
  const hx = p.front ? 21 : 21 + lean, hy = 22 + by - 17;
  box(hx - 6, hy + 2, 14, 4, OUTLINE);
  box(hx - 4, hy - 2, 10, 5, OUTLINE);
  box(hx - 8, hy - 4, 7, 4, OUTLINE);
  box(hx - 12, hy - 4, 5, 5, OUTLINE);
  box(hx - 3, hy - 1, 8, 3, HAT[0]);
  box(hx - 7, hy - 3, 5, 2, HAT[1]);
  box(hx + 3, hy, 2, 2, HAT[2]);
  box(hx - 5, hy + 3, 12, 2, WHITE[0]);
  box(hx - 5, hy + 4, 12, 1, WHITE[1]);
  box(hx - 11, hy - 3, 3, 3, WHITE[0]);
  return c;
}

const cache = new Map<string, HTMLCanvasElement>();
const STEPS = 8; // poses per stride cycle

/** Draws him with feet centered at (x, y). facing: 1 = right, -1 = left. */
export function drawSasquatch(
  ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1, walkFrame: number, t: number,
  front = false,
) {
  const moving = walkFrame > 0;
  // Patterson-film lumber: long slow strides, heavy bob, arms opposite the legs
  const i = moving ? Math.floor(walkFrame * (STEPS / 2)) % STEPS : 0;
  const phase = (i / STEPS) * Math.PI * 2;
  const pose: Pose = moving
    ? {
      step: Math.round(Math.sin(phase) * 2) / 2,
      bob: -Math.round(Math.abs(Math.sin(phase)) * 2),
      arm: -Math.round(Math.sin(phase) * 2) / 2,
      lean: 2,
      // every so often he glances back at the camera, like the famous film
      glance: t % 7000 < 1400,
      front: false,
    }
    : { step: 0, bob: 0, arm: 0, lean: 0, glance: false, front };
  const key = `${pose.step}|${pose.bob}|${pose.arm}|${pose.lean}|${pose.glance}|${pose.front}`;
  let sprite = cache.get(key);
  if (!sprite) {
    sprite = render(pose);
    cache.set(key, sprite);
  }
  const dx = Math.round(x), dy = Math.round(y) - FOOT_Y;
  if (facing === 1) {
    ctx.drawImage(sprite, dx - FOOT_X, dy);
  } else {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, -FOOT_X, 0);
    ctx.restore();
  }
}
