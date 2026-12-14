// STUB: Felix's real family-guard AI replaces this file at merge. Same exports.
import type { Direction } from "./art/types";

export type LevelId = "main" | "upstairs" | "basement" | "yard";
export type Guard = { name: string; level: LevelId; x: number; y: number; dir: Direction; state: "patrol" | "alert" | "chase" | "stunned" | "return" };
export type GuardWorld = {
  level: LevelId;
  px: number; py: number; pz: number;
  blockedOn: (level: LevelId, x: number, y: number) => boolean;
  now: number;
};

export function makeGuards(): Guard[] {
  return [{ name: "Mom", level: "main", x: 30, y: 12, dir: "down", state: "patrol" }];
}

export function resetGuards(guards: Guard[]): void {
  guards.splice(0, guards.length, ...makeGuards());
}

/** Stub: stands still; catches Tess if she walks right into it on the ground. */
export function updateGuards(guards: Guard[], _dt: number, w: GuardWorld): Guard | null {
  return guards.find((g) => g.level === w.level && w.pz < 0.5 && Math.hypot(g.x - w.px, g.y - w.py) < 1) ?? null;
}

export function startleGuards(guards: Guard[], w: GuardWorld): boolean {
  return guards.some((g) => g.level === w.level && Math.hypot(g.x - w.px, g.y - w.py) < 5);
}

export function guardDrawItems(guards: Guard[], level: LevelId, P: number, now: number) {
  void now;
  return guards.filter((g) => g.level === level).map((g) => ({
    depth: g.y,
    draw: (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(Math.round(g.x * P) - 4, Math.round(g.y * P) - 24, 8, 24);
    },
  }));
}
