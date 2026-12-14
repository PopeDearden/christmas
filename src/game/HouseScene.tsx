"use client";
// The front of the house at night with the two dogs romping in the snow: the backdrop for the
// login and title screens. Draws itself into a canvas sized to the window (integer zoom, crisp pixels).
import { useEffect, useRef } from "react";
import { SCENE_H, SCENE_W, drawHouseFront } from "./art/houseFront";
import { drawDoodle } from "./art/doodle";
import { drawBuddy, makeBuddy } from "./buddy";
import type { Direction } from "./art/types";

/** A dog romping around the front yard of the intro scene (scene pixels). */
type Romp = { x: number; y: number; tx: number; ty: number; dir: Direction; walk: number; rest: number; speed: number };
const newRomp = (x: number, y: number, speed: number): Romp => ({ x, y, tx: x, ty: y, dir: "right", walk: 0, rest: 0, speed });

function stepRomp(d: Romp, dt: number, now: number) {
  const dx = d.tx - d.x, dy = d.ty - d.y, dist = Math.hypot(dx, dy);
  if (dist < 2) {
    d.walk = 0;
    if (now > d.rest) {
      d.tx = 20 + Math.random() * (SCENE_W - 40);
      d.ty = 172 + Math.random() * (SCENE_H - 182);
      d.rest = now + 300 + Math.random() * 1200;
    }
    return;
  }
  if (now < d.rest) return;
  const st = Math.min(dist, d.speed * dt);
  d.x += (dx / dist) * st;
  d.y += (dy / dist) * st;
  d.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
  d.walk += st * 0.2;
}

export default function HouseScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const dog = newRomp(120, 190, 70), sister = newRomp(300, 185, 95);
    const buddy = makeBuddy(0, 0);
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const zoom = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / SCENE_W, (window.innerHeight * dpr) / SCENE_H)));
      canvas.width = SCENE_W * zoom;
      canvas.height = SCENE_H * zoom;
      canvas.style.width = `${(SCENE_W * zoom) / dpr}px`;
      canvas.style.height = `${(SCENE_H * zoom) / dpr}px`;
      ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
      ctx.imageSmoothingEnabled = false;
      stepRomp(dog, dt, now);
      stepRomp(sister, dt, now);
      drawHouseFront(ctx, now);
      // draw the nearer dog last
      const dogs = [
        { y: dog.y, draw: () => drawDoodle(ctx, dog.x, dog.y, dog.dir, dog.walk) },
        {
          y: sister.y,
          draw: () => {
            buddy.dir = sister.dir;
            buddy.walk = sister.walk;
            buddy.z = sister.walk > 0 ? Math.abs(Math.sin(now / 160)) * 0.4 : 0; // bouncy
            drawBuddy(ctx, buddy, sister.x, sister.y);
          },
        },
      ].sort((a, b) => a.y - b.y);
      for (const d of dogs) d.draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} style={{ display: "block", imageRendering: "pixelated" }} />;
}
