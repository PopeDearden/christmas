"use client";

import { useEffect, useRef, useState } from "react";
import { SCENE_H, SCENE_W, drawHouseFront } from "./art/houseFront";
import { drawDoodle } from "./art/doodle";
import { drawBuddy, makeBuddy } from "./buddy";
import type { Direction } from "./art/types";
import { setMusic, unlockAudio } from "./sound";
import { SNACK_LEVELS } from "./snacks";
import type { GameMode } from "./Game";

const MODES: { id: GameMode; label: string; blurb: string }[] = [
  { id: "peas", label: "🫛 Pea Hunt", blurb: "Find the pea pods hidden on every floor and get bacon from the family." },
  { id: "snacks", label: "🍪 Snack Thief", blurb: "Sneak the Christmas snacks without the family catching you." },
];

const pixelFont = "ui-monospace, 'SF Mono', Menlo, monospace";
const box = {
  position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(640px, 90vw)",
  padding: "24px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
  boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: pixelFont, lineHeight: 1.5,
} as const;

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

/** Title screen (front of the house, dogs playing) → game select → instructions → onStart. */
export default function Intro({ onStart }: { onStart: (mode: GameMode, level: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState<"title" | "select" | "level" | "help">("title");
  const [level, setLevel] = useState(1); // Snack Thief level 1–5
  const [pick, setPick] = useState(0);
  const mode = MODES[pick].id;

  useEffect(() => setMusic("main"), []); // back on the menus: the main song

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      unlockAudio();
      if ((e.key === "f" || e.key === "F") && !e.repeat) { // F toggles full screen here too
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
        return;
      }
      if (page === "select" && ["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
        e.preventDefault();
        setPick((p) => (p + 1) % MODES.length); // only two choices: up and down both toggle
        return;
      }
      if (page === "level" && ["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
        e.preventDefault();
        const up = e.key === "ArrowUp" || e.key === "w" || e.key === "W";
        setLevel((l) => Math.max(1, Math.min(SNACK_LEVELS.length, l + (up ? -1 : 1))));
        return;
      }
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      if (page === "title") setPage("select");
      else if (page === "select") setPage(mode === "snacks" ? "level" : "help");
      else if (page === "level") setPage("help");
      else onStart(mode, level);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", unlockAudio);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", unlockAudio);
    };
  }, [page, onStart, mode, level]);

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

  return (
    <div style={{ position: "fixed", inset: 0, background: "#1b2440", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <canvas ref={canvasRef} style={{ display: "block", imageRendering: "pixelated" }} />
      {page === "title" && (
        <div
          style={{
            position: "fixed", bottom: "4%", left: 0, right: 0, textAlign: "center", fontFamily: pixelFont, color: "#fff",
            fontSize: 22, textShadow: "2px 2px 0 #2a1c1c", animation: "blink 1.2s steps(2) infinite",
          }}
        >
          Press SPACE to start
        </div>
      )}
      {page === "title" ? (
        <div style={{ position: "fixed", top: "6%", left: 0, right: 0, textAlign: "center", fontFamily: pixelFont, color: "#fff" }}>
          <div style={{ fontSize: 44, fontWeight: "bold", textShadow: "3px 3px 0 #8e1b1f, 6px 6px 0 #2a1c1c", letterSpacing: 2 }}>
            A Doodle Christmas
          </div>

          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : page === "select" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 14 }}>Choose a game</div>
          {MODES.map((m, i) => (
            <div
              key={m.id}
              style={{
                padding: "10px 14px", marginBottom: 8, border: `3px solid ${i === pick ? "#d9b25c" : "transparent"}`,
                borderRadius: 4, background: i === pick ? "rgba(217, 178, 92, 0.12)" : "transparent",
              }}
            >
              <div style={{ fontSize: 20, fontWeight: "bold" }}>{i === pick ? "▶ " : "  "}{m.label}</div>
              <div style={{ fontSize: 14, opacity: 0.8, marginTop: 4 }}>{m.blurb}</div>
            </div>
          ))}
          <div style={{ marginTop: 10, opacity: 0.85, fontSize: 14 }}>Up / Down to choose</div>
          <div style={{ marginTop: 10, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to pick
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : page === "level" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 14 }}>🍪 Snack Thief: pick a level</div>
          {SNACK_LEVELS.map((l, i) => (
            <div
              key={l.name}
              style={{
                padding: "6px 14px", marginBottom: 4, border: `3px solid ${i + 1 === level ? "#d9b25c" : "transparent"}`,
                borderRadius: 4, background: i + 1 === level ? "rgba(217, 178, 92, 0.12)" : "transparent", fontSize: 18,
              }}
            >
              {i + 1 === level ? "▶ " : "  "}<b>Level {i + 1}</b>: {l.name}
              <span style={{ opacity: 0.7, fontSize: 14 }}>{"  "}{"❤️".repeat(l.lives)}</span>
              {l.warn && <div style={{ fontSize: 13, color: "#ff8a7a", marginLeft: 22 }}>⚠️ {l.warn}</div>}
            </div>
          ))}
          <div style={{ marginTop: 10, opacity: 0.85, fontSize: 14 }}>Up / Down to choose. The family gets faster and sharper-eyed each level.</div>
          <div style={{ marginTop: 10, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to pick
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : mode === "snacks" ? (
        <div style={box}>
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 12 }}>How to play</div>
          <p style={{ margin: "0 0 10px" }}>
            🍪 The family is guarding the Christmas snacks! Sneak all <b>12</b> without getting caught. <b>Level {level}</b>, <b>{SNACK_LEVELS[level - 1].lives} lives</b>.
          </p>
          <p style={{ margin: "0 0 14px" }}>
            🐶 Bark to make someone jump.{" "}
            {level >= 4 ? "They WILL follow you up and down the stairs." : "They won't follow you up or down the stairs."}{" "}
            {level >= 3 ? "Furniture isn't safe: they can grab you up there!" : "Hop up on furniture: they can't reach you there."}
          </p>
          <div style={{ fontSize: 16, color: "#d9b25c", marginBottom: 6 }}>Controls</div>
          <table style={{ borderSpacing: "14px 4px", marginLeft: -14 }}>
            <tbody>
              <tr><td><b>Arrows / WASD</b></td><td>Run</td></tr>
              <tr><td><b>Space</b></td><td>Jump &amp; bark (jump onto furniture to reach high snacks)</td></tr>
              <tr><td><b>M</b></td><td>Mute / unmute</td></tr>
              <tr><td><b>F</b></td><td>Full screen</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 16, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to begin
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      ) : (
        <div
          style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(640px, 90vw)",
            padding: "24px 30px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c",
            boxShadow: "inset 0 0 0 3px #6b4a2e", borderRadius: 6, color: "#f6ecd6", fontFamily: pixelFont, lineHeight: 1.5,
          }}
        >
          <div style={{ fontSize: 24, color: "#d9b25c", fontWeight: "bold", marginBottom: 12 }}>How to play</div>
          <p style={{ margin: "0 0 10px" }}>
            🫛 Find all <b>12 pea pods</b> hidden around the house: <b>3 on each floor</b> and <b>3 out in the backyard</b>.
          </p>
          <p style={{ margin: "0 0 14px" }}>
            🥓 Visit <b>Mom, Dad, Bubba, Nic and Garit</b>. Walk up to each of them and bark to get a bacon treat.
          </p>
          <div style={{ fontSize: 16, color: "#d9b25c", marginBottom: 6 }}>Controls</div>
          <table style={{ borderSpacing: "14px 4px", marginLeft: -14 }}>
            <tbody>
              <tr><td><b>Arrows / WASD</b></td><td>Run</td></tr>
              <tr><td><b>Space</b></td><td>Jump &amp; bark (jump onto furniture to reach high peas)</td></tr>
              <tr><td><b>M</b></td><td>Mute / unmute</td></tr>
              <tr><td><b>F</b></td><td>Full screen</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 14, opacity: 0.85 }}>Use the stairs and doors to explore every floor and the backyard.</div>
          <div style={{ marginTop: 16, textAlign: "center", fontSize: 18, animation: "blink 1.2s steps(2) infinite" }}>
            Press SPACE to begin
          </div>
          <style>{"@keyframes blink { 50% { opacity: 0.2; } }"}</style>
        </div>
      )}
    </div>
  );
}
