// House art: floors and all y-sorted solids. Placeholder flat-color version.
import { floors, type Solid } from "../houseMap";
import { PX_PER_FOOT as P } from "./types";

/** Ground layer, drawn once per frame before anything y-sorted. */
export function drawGround(ctx: CanvasRenderingContext2D) {
  for (const f of floors) {
    ctx.fillStyle = f.color;
    ctx.fillRect(f.x * P, f.y * P, f.w * P, f.h * P);
  }
}

/** One wall/door/furniture piece. Called in y-order (front edge = s.y + s.h). */
export function drawSolid(ctx: CanvasRenderingContext2D, s: Solid) {
  const lift = Math.round(s.height * P * 0.55);
  const x = Math.round(s.x * P), y = Math.round(s.y * P);
  const w = Math.round(s.w * P), h = Math.round(s.h * P);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x, y + h - lift, w, lift);
  ctx.fillStyle = s.color;
  ctx.fillRect(x, y - lift, w, h);
}

/** Anything drawn over everything else (e.g. light glows). */
export function drawOverlay(_ctx: CanvasRenderingContext2D, _timeMs: number) {}
