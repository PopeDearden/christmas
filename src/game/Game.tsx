"use client";

import { useEffect, useRef } from "react";
import {
  HOUSE_DEPTH, HOUSE_WIDTH, START, floors, solids, windows, type Rect, type Solid,
} from "./houseMap";

const SPEED = 9; // feet per second
const FOOT_W = 1.2; // player collision box (feet), centered on position
const FOOT_H = 0.6;
const PAD = 3; // feet of margin around the house so tall walls fit on screen

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const footBox = (x: number, y: number): Rect => ({
  x: x - FOOT_W / 2, y: y - FOOT_H / 2, w: FOOT_W, h: FOOT_H,
});

const blocked = (x: number, y: number) => {
  const box = footBox(x, y);
  return solids.some((s) => overlaps(box, s));
};

function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * amount)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const player = { ...START, facing: 1 };
    const held = new Set<string>();
    let scale = 16;
    let frame = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      scale = Math.min(
        window.innerWidth / (HOUSE_WIDTH + PAD * 2),
        (window.innerHeight - 60) / (HOUSE_DEPTH + PAD * 2),
      );
      canvas.width = (HOUSE_WIDTH + PAD * 2) * scale * dpr;
      canvas.height = (HOUSE_DEPTH + PAD * 2) * scale * dpr;
      canvas.style.width = `${(HOUSE_WIDTH + PAD * 2) * scale}px`;
      canvas.style.height = `${(HOUSE_DEPTH + PAD * 2) * scale}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (KEYS[e.key]) {
        held.add(e.key);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key);

    const px = (v: number) => (v + PAD) * scale;

    const drawSolid = (s: Solid) => {
      const lift = s.height * scale * 0.55;
      const x = px(s.x), y = px(s.y), w = s.w * scale, h = s.h * scale;
      // front face, then top face lifted up by the object's height
      ctx.fillStyle = shade(s.color, 0.72);
      ctx.fillRect(x, y + h - lift, w, lift);
      ctx.fillStyle = s.color;
      ctx.fillRect(x, y - lift, w, h);
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y - lift, w, h + lift);
      if (s.kind === "wall") {
        ctx.fillStyle = "#3a3330";
        ctx.fillRect(x, y - lift, w, Math.min(h, scale * 0.5));
      }
    };

    const drawPlayer = () => {
      const x = px(player.x), y = px(player.y), u = scale;
      const bob = held.size ? Math.sin(frame / 5) * u * 0.08 : 0;
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath();
      ctx.ellipse(x, y, u * 0.7, u * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // body
      ctx.fillStyle = "#c62828";
      ctx.fillRect(x - u * 0.55, y - u * 1.6 + bob, u * 1.1, u * 1.4);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - u * 0.55, y - u * 0.4 + bob, u * 1.1, u * 0.2);
      // head
      ctx.fillStyle = "#f2c9a0";
      ctx.beginPath();
      ctx.arc(x, y - u * 2 + bob, u * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#222";
      ctx.fillRect(x + player.facing * u * 0.2 - u * 0.06, y - u * 2.05 + bob, u * 0.12, u * 0.12);
      // santa hat
      ctx.fillStyle = "#c62828";
      ctx.beginPath();
      ctx.moveTo(x - u * 0.6, y - u * 2.25 + bob);
      ctx.lineTo(x + u * 0.6, y - u * 2.25 + bob);
      ctx.lineTo(x - player.facing * u * 0.5, y - u * 3.1 + bob);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(x - u * 0.65, y - u * 2.35 + bob, u * 1.3, u * 0.22);
      ctx.beginPath();
      ctx.arc(x - player.facing * u * 0.5, y - u * 3.1 + bob, u * 0.18, 0, Math.PI * 2);
      ctx.fill();
    };

    const step = (dt: number) => {
      let dx = 0, dy = 0;
      held.forEach((k) => { dx += KEYS[k][0]; dy += KEYS[k][1]; });
      if (!dx && !dy) return;
      const len = Math.hypot(dx, dy);
      const mx = (dx / len) * SPEED * dt, my = (dy / len) * SPEED * dt;
      if (dx) player.facing = Math.sign(dx);
      // resolve each axis separately so you slide along walls
      if (!blocked(player.x + mx, player.y)) player.x += mx;
      if (!blocked(player.x, player.y + my)) player.y += my;
    };

    const draw = () => {
      ctx.fillStyle = "#1b3a2a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const f of floors) {
        ctx.fillStyle = f.color;
        ctx.fillRect(px(f.x), px(f.y), f.w * scale, f.h * scale);
      }
      ctx.fillStyle = "rgba(90,60,30,0.35)";
      ctx.font = `${Math.max(10, scale * 0.8)}px sans-serif`;
      ctx.textAlign = "center";
      for (const f of floors) {
        if (f.label) ctx.fillText(f.label, px(f.x + f.w / 2), px(f.y) + scale * 2.2);
      }

      // y-sort everything by its front edge so the player walks behind/in front of things
      const items: { depth: number; draw: () => void }[] = solids.map((s) => ({
        depth: s.y + s.h, draw: () => drawSolid(s),
      }));
      items.push({ depth: player.y + FOOT_H / 2, draw: drawPlayer });
      items.sort((a, b) => a.depth - b.depth);
      for (const it of items) it.draw();

      // windows on the back wall
      const lift = 2.2 * scale * 0.55;
      ctx.fillStyle = "rgba(170,215,240,0.9)";
      for (const w of windows) {
        ctx.fillRect(px(w.x), px(0) - lift + scale * 0.5, w.w * scale, lift - scale * 0.2);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame++;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };

    resize();
    let raf = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", () => held.clear());
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ display: "block", margin: "0 auto" }} />;
}
