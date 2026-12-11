"use client";

import { useEffect, useRef } from "react";
import { HOUSE_DEPTH, HOUSE_WIDTH, START, solids, type Rect } from "./houseMap";
import { drawGround, drawOverlay, drawSolid } from "./art/house";
import { drawDoodle } from "./art/doodle";
import { PX_PER_FOOT as P, type Direction } from "./art/types";

const SPEED = 9; // feet per second
const STEPS_PER_FOOT = 0.65; // walk animation speed (6-frame stride)
const FOOT_W = 1.0; // narrow enough to squeeze between dining chairs (1.1 ft gaps) // player collision box (feet), centered on position
const FOOT_H = 0.7;
const VIEW_FEET = 34; // roughly how many feet of house fit across the screen
// Never zoom in so far that less than this much house is visible (small or
// short windows would otherwise round up to a cramped view).
const MIN_VIEW_W = 26;
const MIN_VIEW_H = 15;
const PAD = 4; // feet the camera may show past the house edges

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const blocked = (x: number, y: number) => {
  const box = { x: x - FOOT_W / 2, y: y - FOOT_H / 2, w: FOOT_W, h: FOOT_H };
  return solids.some((s) => overlaps(box, s));
};

const clamp = (v: number, lo: number, hi: number) =>
  lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const player = { ...START, dir: "down" as Direction, walk: 0 };
    const held = new Set<string>();
    let zoom = 3; // screen pixels per art pixel (integer keeps pixels crisp)
    let last = performance.now();

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      // Integer zoom nearest to VIEW_FEET across, capped so at least
      // MIN_VIEW_W x MIN_VIEW_H feet stay visible. Uses device pixels, so a
      // retina screen gets a proportionally higher zoom (same view, sharper).
      // e.g. 1440x900 @1x -> 3 (30 ft), 1280x720 -> 2, 2880x1800 -> 5.
      const ideal = Math.round(canvas.width / (VIEW_FEET * P));
      const cap = Math.floor(Math.min(canvas.width / (MIN_VIEW_W * P), canvas.height / (MIN_VIEW_H * P)));
      zoom = Math.max(1, Math.min(ideal, cap));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (KEYS[e.key]) {
        held.add(e.key);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key);
    const onBlur = () => held.clear();

    const step = (dt: number) => {
      let dx = 0, dy = 0;
      held.forEach((k) => { dx += KEYS[k][0]; dy += KEYS[k][1]; });
      if (!dx && !dy) {
        player.walk = 0;
        return;
      }
      if (dx) player.dir = dx < 0 ? "left" : "right";
      else player.dir = dy < 0 ? "up" : "down";
      const len = Math.hypot(dx, dy);
      const mx = (dx / len) * SPEED * dt, my = (dy / len) * SPEED * dt;
      // resolve each axis separately so you slide along walls
      if (!blocked(player.x + mx, player.y)) player.x += mx;
      if (!blocked(player.x, player.y + my)) player.y += my;
      player.walk += SPEED * dt * STEPS_PER_FOOT;
    };

    const draw = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#0f2419";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // camera: centered on the player, clamped to the house (+ padding)
      const viewW = canvas.width / zoom, viewH = canvas.height / zoom;
      const camX = clamp(player.x * P - viewW / 2, -PAD * P, (HOUSE_WIDTH + PAD) * P - viewW);
      const camY = clamp(player.y * P - viewH / 2, -PAD * P, (HOUSE_DEPTH + PAD) * P - viewH);
      ctx.setTransform(zoom, 0, 0, zoom, -Math.round(camX * zoom), -Math.round(camY * zoom));
      ctx.imageSmoothingEnabled = false;

      drawGround(ctx);
      // y-sort by front edge so the player walks behind/in front of things
      const items: { depth: number; draw: () => void }[] = solids.map((s) => ({
        depth: s.y + s.h, draw: () => drawSolid(ctx, s),
      }));
      items.push({
        depth: player.y + FOOT_H / 2,
        draw: () => drawDoodle(ctx, player.x * P, player.y * P, player.dir, player.walk),
      });
      items.sort((a, b) => a.depth - b.depth);
      for (const it of items) it.draw();
      drawOverlay(ctx, now);
    };

    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    resize();
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ display: "block" }} />;
}
