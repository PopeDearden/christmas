"use client";

// Dev-only preview of character sprites: every palette in all 4 directions,
// idle + 4 walk frames, plus a live walking row.
import { useEffect, useRef } from "react";
import { PLAYER_PALETTE, drawCharacter } from "@/game/art/character";
import { drawDoodle } from "@/game/art/doodle";
import type { CharacterPalette, Direction } from "@/game/art/types";

const SAMPLES: [string, CharacterPalette][] = [
  ["Player", PLAYER_PALETTE],
  ["Mom", { skin: "#e8b48a", hair: "#a4532b", shirt: "#2e7d4f", pants: "#4a3550", shoes: "#2a1d14", hairStyle: "long", sweaterPattern: "stripe", patternColor: "#f3e3b5" }],
  ["Grandpa", { skin: "#f0c8a8", hair: "#d8d8d8", shirt: "#7a4a2e", pants: "#3b3b46", shoes: "#1f1a18", hairStyle: "bald", beard: "#ececec", glasses: "#3a2a20" }],
  ["Sister", { skin: "#8d5a3b", hair: "#2a1a14", shirt: "#3f6fc4", pants: "#2b2d42", shoes: "#6b2a2a", hairStyle: "bun", sweaterPattern: "snowflake" }],
  ["Uncle", { skin: "#c68b63", hair: "#3b2a1e", shirt: "#8e2a4a", pants: "#36404f", shoes: "#2a1d14", hat: "#2f7d5a", hatStyle: "beanie", beard: "#3b2a1e" }],
  ["Aunt", { skin: "#f5d0b5", hair: "#e0b04a", shirt: "#5b3f8c", pants: "#2b2d42", shoes: "#3a2418", hairStyle: "long", hat: "#c62828" }],
  ["Grandma", { skin: "#eac1a0", hair: "#b8b4c0", shirt: "#b03a5b", pants: "#4a3a38", shoes: "#2a1d14", hairStyle: "bun", glasses: "#6b4a2a", sweaterPattern: "stripe" }],
  ["Dad", { skin: "#d9a27a", hair: "#4a3020", shirt: "#2c5f8a", pants: "#3a3a40", shoes: "#2a1d14", hairStyle: "bald", hat: "#c62828", hatStyle: "beanie", sweaterPattern: "snowflake" }],
];
const DIRS: Direction[] = ["down", "left", "right", "up"];
const Z = 4;
const CELL = 24;

export default function CharactersPage() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    let raf = 0;
    const t0 = performance.now();
    const draw = (t: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#e9dcc4";
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(Z, 0, 0, Z, 0, 0);
      const live = 1 + ((t - t0) / 1000) * 6;
      SAMPLES.forEach(([, pal], row) => {
        DIRS.forEach((dir, d) => {
          for (let k = 0; k < 6; k++) {
            const wf = k === 0 ? 0 : k === 5 ? live : k;
            const col = d * 6 + k;
            drawCharacter(ctx, col * CELL + CELL / 2 + 4, row * 40 + 78, dir, wf, pal);
          }
        });
      });
      DIRS.forEach((dir, d) => {
        for (let k = 0; k < 6; k++) {
          const wf = k === 0 ? 0 : k === 5 ? live : k;
          drawDoodle(ctx, (d * 6 + k) * 30 + 18, 30, dir, wf);
        }
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <main style={{ padding: 16, fontFamily: "monospace" }}>
      <p>Rows: Doodle (player), {SAMPLES.map(([n]) => n).join(", ")}. Per direction (down, left, right, up): idle, frames 1-4, live.</p>
      <canvas ref={ref} width={(24 * 30 + 16) * Z} height={(SAMPLES.length * 40 + 40) * Z}
        style={{ imageRendering: "pixelated" }} />
    </main>
  );
}
