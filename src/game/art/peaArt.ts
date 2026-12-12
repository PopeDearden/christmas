// Floating pea pod and poop sprites, drawn in art-pixel space like the rest.
import { OUT, rect, type Ctx } from "./draw";

const OUTLINE = "#1f3d14";
const POD = ["#c4f08a", "#93d85c", "#6cbd3e", "#4c9a2c", "#337420"]; // light -> dark
const PEA = ["#f2ffd6", "#c9f28c", "#9edc5f", "#74b843"];
const STEM = ["#6d8f2a", "#4b6a1a"];

const SIZE = 18;
let podSprite: HTMLCanvasElement | null = null;

/**
 * A plump, crescent-curved pea pod tilted 45° (stem up-right). The spine bows
 * toward the upper-left so both pointed tips curl down-right, like a smile
 * seen at an angle. The seam along the outer (lit) curve is split open to show
 * three peas that follow the arc. Built per pixel in pod space, then outlined.
 */
function buildPod(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext("2d")!;
  const col: (string | null)[] = new Array(SIZE * SIZE).fill(null);
  const mid = (SIZE - 1) / 2;
  const LEN = 6.6; // half-length along the pod
  const BOW = 2.1; // how far the middle bows out past the tips
  const W = 2.9; // half-thickness at the middle
  const spine = (t: number) => -BOW * (1 - t * t) + BOW * 0.45; // negative = upper-left
  const peaU = [-3.3, 0, 3.3];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // rotate -45°: u runs bottom-left -> top-right, v across (negative = upper-left)
      const dx = x - mid, dy = y - mid + 0.5;
      const u = (dx - dy) / Math.SQRT2, v = (dx + dy) / Math.SQRT2;
      const t = u / LEN;
      if (Math.abs(t) > 1) continue;
      const vv = v - spine(t);
      const half = W * Math.pow(1 - t * t, 0.7) + 0.15; // plump middle, pointed tips
      if (Math.abs(vv) > half) continue;
      // shading across the pod: outer curve lit, inner curve dark
      const k = (vv / half + 1) / 2; // 0 outer edge .. 1 inner edge
      let shade = k < 0.2 ? 0 : k < 0.42 ? 1 : k < 0.66 ? 2 : k < 0.86 ? 3 : 4;
      if (Math.abs(t) > 0.8) shade = Math.min(4, shade + 1);
      col[y * SIZE + x] = POD[shade];
      // open seam on the outer side: peas sit along the curve
      for (const pu of peaU) {
        const du = u - pu, dv = vv + 0.35;
        const d = Math.hypot(du, dv);
        if (Math.abs(t) > 0.72) continue;
        if (d >= 1.5 && d < 2.1 && dv > -1.2) col[y * SIZE + x] = POD[4]; // shadowed seam lip
        if (d < 1.5) {
          const pk = du * 0.6 + dv * 0.8; // light from upper left
          col[y * SIZE + x] = d < 0.75 && pk < 0 ? PEA[0] : pk < 0.1 ? PEA[1] : d < 1.2 ? PEA[2] : PEA[3];
        }
      }
    }
  }
  // small curled stem off the top-right tip
  const tu = LEN, tv = spine(1);
  const tx = Math.round(mid + (tu + tv) / Math.SQRT2), ty = Math.round(mid - 0.5 + (tv - tu) / Math.SQRT2);
  const stem: [number, number, string][] = [
    [tx, ty, STEM[0]], [tx + 1, ty - 1, STEM[0]], [tx + 1, ty - 2, STEM[1]], [tx, ty - 2, STEM[1]],
  ];
  for (const [x, y, c2] of stem) if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) col[y * SIZE + x] = c2;
  // outline around everything
  const filled = (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && col[y * SIZE + x] !== null;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (filled(x, y)) {
        g.fillStyle = col[y * SIZE + x]!;
        g.fillRect(x, y, 1, 1);
      } else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
        g.fillStyle = OUTLINE;
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

/** Pea pod hovering above (x, y), bobbing with time. */
export function drawPea(ctx: Ctx, x: number, y: number, t: number, phase: number) {
  if (!podSprite) podSprite = buildPod();
  x = Math.round(x);
  y = Math.round(y);
  const bob = Math.round(Math.sin(t / 450 + phase) * 0.8); // gentle 1px float
  const sw = 6;
  rect(ctx, x - sw / 2, y - 1, sw, 2, "rgba(40,25,10,0.22)");
  const top = y - SIZE - 2 + bob;
  ctx.drawImage(podSprite, x - SIZE / 2, top);
  // twinkle, like a coin
  const tw = Math.floor(t / 120 + phase * 3) % 9;
  if (tw < 2) {
    const sx = x - 3 + tw * 4, sy = top + 2 + tw * 2;
    rect(ctx, sx, sy - 1, 1, 3, "#ffffff");
    rect(ctx, sx - 1, sy, 3, 1, "#ffffff");
  }
}

/** Little brown swirl with stink lines. (x, y) is where it sits. */
export function drawPoop(ctx: Ctx, x: number, y: number, t: number) {
  x = Math.round(x);
  y = Math.round(y);
  rect(ctx, x - 4, y - 1, 9, 2, "rgba(40,25,10,0.25)");
  const B = ["#8a5a2b", "#6b4220", "#4e2f15"];
  rect(ctx, x - 5, y - 4, 11, 4, OUT);
  rect(ctx, x - 4, y - 7, 9, 3, OUT);
  rect(ctx, x - 2, y - 9, 5, 2, OUT);
  rect(ctx, x - 4, y - 3, 9, 2, B[1]);
  rect(ctx, x - 4, y - 4, 9, 1, B[0]);
  rect(ctx, x - 3, y - 6, 7, 2, B[1]);
  rect(ctx, x - 3, y - 7, 6, 1, B[0]);
  rect(ctx, x - 1, y - 8, 3, 1, B[0]);
  rect(ctx, x + 3, y - 2, 1, 1, B[2]);
  rect(ctx, x - 2, y - 6, 1, 1, "#b0804a");
  // wavy stink lines drifting up
  for (let i = 0; i < 3; i++) {
    const phase = (t / 400 + i * 0.33) % 1;
    const sy = y - 11 - Math.floor(phase * 8);
    const sx = x - 4 + i * 4 + Math.round(Math.sin(t / 150 + i) * 1);
    const a = (1 - phase) * 0.6;
    rect(ctx, sx, sy, 1, 2, `rgba(120,150,60,${a})`);
    rect(ctx, sx + 1, sy - 2, 1, 2, `rgba(120,150,60,${a})`);
  }
}
