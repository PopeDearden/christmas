// Floating pea pod and poop sprites, drawn in art-pixel space like the rest.
import { OUT, rect, type Ctx } from "./draw";

const POD = ["#9be36b", "#6cc24a", "#4a9a35", "#2f6b24"]; // light -> dark
const PEA = ["#c8f59a", "#8fd85e"];

/** Pea pod hovering above (x, y), bobbing with time. */
export function drawPea(ctx: Ctx, x: number, y: number, t: number, phase: number) {
  x = Math.round(x);
  y = Math.round(y);
  const bob = Math.round(Math.sin(t / 260 + phase) * 2);
  // shadow on the floor shrinks as the pod rises
  const sw = bob > 0 ? 7 : 6;
  rect(ctx, x - sw / 2, y - 1, sw, 2, "rgba(40,25,10,0.22)");

  const top = y - 13 + bob;
  // pod outline: a little banana shape, tilted
  rect(ctx, x - 6, top + 2, 12, 5, OUT);
  rect(ctx, x - 7, top + 3, 1, 3, OUT);
  rect(ctx, x + 6, top + 1, 2, 3, OUT);
  rect(ctx, x - 5, top + 1, 10, 1, OUT);
  rect(ctx, x - 5, top + 7, 10, 1, OUT);
  // body
  rect(ctx, x - 6, top + 3, 12, 3, POD[1]);
  rect(ctx, x - 5, top + 2, 10, 1, POD[0]);
  rect(ctx, x - 5, top + 6, 10, 1, POD[2]);
  rect(ctx, x + 6, top + 2, 1, 1, POD[1]);
  // three peas peeking out of the seam
  for (const dx of [-4, -1, 2]) {
    rect(ctx, x + dx, top + 3, 2, 2, PEA[1]);
    rect(ctx, x + dx, top + 3, 1, 1, PEA[0]);
  }
  // stem curl
  rect(ctx, x + 7, top, 1, 2, POD[3]);
  rect(ctx, x + 8, top - 1, 1, 1, POD[3]);
  // twinkle, like a coin
  const tw = Math.floor(t / 120 + phase * 3) % 8;
  if (tw < 2) {
    const sx = x - 3 + tw * 5, sy = top - 2;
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
