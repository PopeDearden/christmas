"use client";

// Dev-only preview of character sprites (16 px/ft art):
// - top left: the doodle, one row per direction: idle, walk frames 1-6, live
// - top right: the player human, same layout
// - below: every palette, per direction: idle + live walk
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
const Z = 2; // screen px per art px
const DOG_W = 58; // doodle cell
const MAN_W = 44, MAN_H = 72; // human cell
const STRIP = 8; // idle, 6 frames, live
const TOP = DIRS.length * MAN_H; // height of the top section
const ART_W = STRIP * DOG_W + 16 + STRIP * MAN_W;
const ART_H = TOP + 16 + Math.ceil(SAMPLES.length / 2) * MAN_H;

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
      const wf = (k: number) => (k === 0 ? 0 : k === STRIP - 1 ? live : k);
      DIRS.forEach((dir, d) => {
        for (let k = 0; k < STRIP; k++) {
          drawDoodle(ctx, k * DOG_W + DOG_W / 2, d * MAN_H + MAN_H / 2 + 20, dir, wf(k));
          drawCharacter(ctx, STRIP * DOG_W + 16 + k * MAN_W + MAN_W / 2, d * MAN_H + MAN_H - 4, dir, wf(k), PLAYER_PALETTE);
        }
      });
      SAMPLES.forEach(([, pal], i) => {
        const ox = (i % 2) * (STRIP * MAN_W + 16), oy = TOP + 16 + Math.floor(i / 2) * MAN_H;
        DIRS.forEach((dir, d) => {
          for (let k = 0; k < 2; k++) {
            drawCharacter(ctx, ox + (d * 2 + k) * MAN_W + MAN_W / 2, oy + MAN_H - 4, dir, k ? live : 0, pal);
          }
        });
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <main style={{ padding: 16, fontFamily: "monospace" }}>
      <p>
        Top: doodle and player, rows down/left/right/up: idle, walk frames 1-6, live.
        Below: {SAMPLES.map(([n]) => n).join(", ")} (two per row), each direction idle + live.
      </p>
      <canvas ref={ref} width={ART_W * Z} height={ART_H * Z} style={{ imageRendering: "pixelated" }} />
    </main>
  );
}
