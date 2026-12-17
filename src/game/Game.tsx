"use client";

import { useEffect, useRef, useState } from "react";
import {
  FROM_BASEMENT, FROM_UPSTAIRS, FROM_YARD, HOUSE_DEPTH, HOUSE_WIDTH, PATIO_DOORS, START, STAIRS_DOWN, STAIRS_UP,
  solids,
  type Rect, type Solid,
} from "./houseMap";
import {
  ARRIVE_FROM_BASEMENT, ARRIVE_FROM_MAIN, FOX_AREA, SQUATCH_AREA, drawFox, YARD_DEPTH, YARD_TO_BASEMENT, YARD_TO_MAIN, YARD_WIDTH,
  drawYardGround, drawYardOverlay, yardSolids,
} from "./yard";
import {
  ARRIVE_BASEMENT, BASEMENT_TO_YARD, FROM_YARD_TO_BASEMENT, BASE_DEPTH, BASE_WIDTH, STAIRS_BACK_UP, baseSolids, drawBasementGround, drawBasementOverlay,
} from "./basement";
import {
  ARRIVE_UPSTAIRS, STAIRS_BACK_DOWN, UP_DEPTH, UP_WIDTH, drawUpstairsGround, drawUpstairsOverlay, upSolids,
} from "./upstairs";
import { drawGround, drawOverlay, drawSolid } from "./art/house";
import { drawDoodle } from "./art/doodle";
import { PX_PER_FOOT as P, type Direction } from "./art/types";
import { drawPea, drawPoop } from "./art/peaArt";
import {
  EAT_RADIUS, PEAS_PER_POOP, PEA_SPOTS, POOP_COUNTDOWN_MS, SQUAT_MS,
} from "./peas";
import PeaHud, { type HudState } from "./PeaHud";
import { DAD_SPOT, drawDad, drawGolfBall } from "./dad";
import { drawBubba, makeBubba, updateBubba } from "./bubba";
import { drawBuddy, makeBuddy, updateBuddy } from "./buddy";
import { MOM_SPOT, NICK_SPOT, drawMom, drawNick } from "./family";
import {
  TREAT_RADIUS, drawBacon, drawBall, drawGarit, drawSpeechBubble, makeGarit, updateGarit,
} from "./garit";
import { SCENE, bigfootAt, phoebeAt, shock, yardSceneItems } from "./ending";
import { SNACK_LEVELS, SNACK_SPOTS, drawSnack } from "./snacks";
import { formatTime, getTop, saveTime, type Player, type TopTime } from "./api";
import { GUARD_TUNING, guardDrawItems, guardsArrive, makeGuards, setGuardLevel, resetGuards, startleGuards, updateGuards, type Guard, type GuardWorld } from "./guards";
import { initAudio, playBark, playMomFart, setGarageEngine, stopMomFart, playMunch, playPoop, toggleMute, unlockAudio, setMusic } from "./sound";

const SPEED = 7; // feet per second
const STEPS_PER_FOOT = 1.3; // walk animation speed: fast little scurrying paws
const FOOT_W = 1.0; // narrow enough to squeeze between dining chairs (1.1 ft gaps) // player collision box (feet), centered on position
const FOOT_H = 0.7;
const JUMP_V = 9.5; // feet/second up; peaks about 1.5 ft
const GRAVITY = 30; // feet/second²
const VIEW_FEET = 34; // roughly how many feet of house fit across the screen
const PAD = 4; // feet the camera may show past the house edges

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

type LevelId = "main" | "upstairs" | "basement" | "yard";
type Level = {
  width: number;
  depth: number;
  solids: Solid[];
  ground: (ctx: CanvasRenderingContext2D) => void;
  overlay: (ctx: CanvasRenderingContext2D, t: number) => void;
};
const LEVELS: Record<LevelId, Level> = {
  main: { width: HOUSE_WIDTH, depth: HOUSE_DEPTH, solids, ground: drawGround, overlay: drawOverlay },
  upstairs: { width: UP_WIDTH, depth: UP_DEPTH, solids: upSolids, ground: drawUpstairsGround, overlay: drawUpstairsOverlay },
  yard: { width: YARD_WIDTH, depth: YARD_DEPTH, solids: yardSolids, ground: drawYardGround, overlay: drawYardOverlay },
  basement: { width: BASE_WIDTH, depth: BASE_DEPTH, solids: baseSolids, ground: drawBasementGround, overlay: drawBasementOverlay },
};
let level: Level = LEVELS.main;

const inRect = (x: number, y: number, r: Rect) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

const footBox = (x: number, y: number): Rect => ({ x: x - FOOT_W / 2, y: y - FOOT_H / 2, w: FOOT_W, h: FOOT_H });

/** Walls and doors always block; furniture blocks unless she's up at or above its top. */
const blocked = (x: number, y: number, z: number) => {
  const box = footBox(x, y);
  return level.solids.some((s) => s.collide !== false && overlaps(box, s) &&
    (s.kind !== "furniture" || s.height > z + 0.05));
};

/** Height of whatever she'd be standing on at (x, y): the floor or a piece of furniture. */
const groundAt = (x: number, y: number, z: number) => {
  const box = footBox(x, y);
  let g = 0;
  for (const s of level.solids) {
    if (s.kind === "furniture" && s.height <= z + 0.05 && overlaps(box, s)) g = Math.max(g, s.height);
  }
  return g;
};

/** The hot tub she's sitting in (standing on its top), if any. */
const tubUnder = (x: number, y: number, z: number) => {
  const box = footBox(x, y);
  return level.solids.find((s) => s.art === "hotTub" && Math.abs(z - s.height) < 0.05 && overlaps(box, s));
};

/**
 * Stair flights: while on one the dog grows as she climbs (or shrinks as she
 * goes down), and a sign says where it leads. Progress runs from the foot of
 * the flight (x0) to where it switches floors (x1).
 */
const FLIGHTS: { level: LevelId; x0: number; x1: number; y0: number; y1: number; grow: number; label: string }[] = [
  { level: "main", x0: 39.3, x1: 42, y0: 22.45, y1: 26, grow: 0.22, label: "⬆ Upstairs" },
  { level: "main", x0: 39.3, x1: 42, y0: 18.5, y1: 22.05, grow: -0.22, label: "⬇ Basement" },
  { level: "upstairs", x0: 60.4, x1: 63, y0: 16.5, y1: 22.8, grow: -0.22, label: "⬇ Main floor" },
  { level: "basement", x0: 65.4, x1: 71, y0: 24.8, y1: 31.2, grow: 0.22, label: "⬆ Main floor" },
];
const flightAt = (lv: LevelId, x: number, y: number) =>
  FLIGHTS.find((f) => f.level === lv && x >= f.x0 - 0.3 && y >= f.y0 && y <= f.y1);

const clamp = (v: number, lo: number, hi: number) =>
  lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));

/** Ground-level collision against any level's solids (same rules as `blocked` at z=0). */
const blockedOn = (lv: LevelId, x: number, y: number) => {
  const box = footBox(x, y);
  return LEVELS[lv].solids.some((s) => s.collide !== false && overlaps(box, s) && (s.kind !== "furniture" || s.height > 0.05));
};

/** A chunky gold pixel arrow (up or down) with a dark outline, centered on (x, y). */
function drawDoorArrow(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean) {
  const rows = ["...#...", "..###..", ".#####.", "#######", "..###..", "..###..", "..###.."];
  const shape = up ? rows : [...rows].reverse();
  const H = shape.length, W = shape[0].length;
  const at = (c: number, r: number) => r >= 0 && r < H && c >= 0 && c < W && shape[r][c] === "#";
  for (let r = -1; r <= H; r++) {
    for (let c = -1; c <= W; c++) {
      if (at(c, r)) continue;
      if (at(c + 1, r) || at(c - 1, r) || at(c, r + 1) || at(c, r - 1)) {
        ctx.fillStyle = "#2a1c1c";
        ctx.fillRect(x - 3 + c, y - 3 + r, 1, 1);
      }
    }
  }
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (!at(c, r)) continue;
      ctx.fillStyle = (up ? r : H - 1 - r) < 3 ? "#ffe27a" : "#d9a520";
      ctx.fillRect(x - 3 + c, y - 3 + r, 1, 1);
    }
  }
}

const PAUSE_ITEMS = ["resume", "restart", "sound", "quit"] as const;

export type GameMode = "peas" | "snacks";
const PORTRAIT: Record<string, string> = {
  Mom: "mom", Dad: "dad", Bubba: "bubba", Garit: "garit", Nic: "nick", Taylor: "taylor", Michael: "michael",
};
const CAUGHT_MS = 1200;
const INVULN_MS = 2000;

export default function Game({
  mode = "peas", level: snackLevel = 1, player: me = null, onMenu, onNextLevel, onRestart, onPeaDone, onLevelWon,
}: {
  mode?: GameMode; level?: number; player?: Player | null; onMenu?: () => void; onNextLevel?: () => void;
  onRestart?: () => void; onPeaDone?: () => void; onLevelWon?: (level: number) => void;
}) {
  const onLevelWonRef = useRef(onLevelWon);
  useEffect(() => { onLevelWonRef.current = onLevelWon; }, [onLevelWon]);
  const [overItem, setOverItem] = useState(0); // GAME OVER menu: 0 = try again, 1 = menu
  const [theEndShown, setTheEndShown] = useState(false); // Pea Hunt is over: "Merry Christmas" card
  const onRestartRef = useRef(onRestart);
  const onPeaDoneRef = useRef(onPeaDone);
  useEffect(() => { onRestartRef.current = onRestart; onPeaDoneRef.current = onPeaDone; }, [onRestart, onPeaDone]);
  const [pauseMenu, setPauseMenu] = useState<number | null>(null); // null = playing; else the highlighted menu item
  const meRef = useRef(me);
  useEffect(() => { meRef.current = me; }, [me]);
  const maxLives = SNACK_LEVELS[snackLevel - 1]?.lives ?? 3;
  const onNextRef = useRef(onNextLevel);
  useEffect(() => { onNextRef.current = onNextLevel; }, [onNextLevel]);
  const snackMode = mode === "snacks";
  const onMenuRef = useRef(onMenu);
  useEffect(() => { onMenuRef.current = onMenu; }, [onMenu]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [muted, setMuted] = useState(false);
  const [stairSign, setStairSign] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ name: string; portrait: string; text: string } | null>(null);
  const [snackHud, setSnackHud] = useState({ eaten: 0, total: SNACK_SPOTS.length, lives: maxLives });
  const [snackEnd, setSnackEnd] = useState<"won" | "lost" | null>(null);
  const [timerMs, setTimerMs] = useState(0);
  const [winMs, setWinMs] = useState(0);
  const [hud, setHud] = useState<HudState>({
    bar: 0, secondsLeft: null, eaten: 0, total: PEA_SPOTS.length, bacon: 0, baconTotal: 5,
  });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    initAudio();
    setMusic(mode === "snacks" ? "snacks" : "main");
    const player = { ...START, z: 0, vz: 0, dir: "down" as Direction, walk: 0 };
    // dev only: ?at=x,y starts the dog somewhere else (handy for checking a room)
    if (process.env.NODE_ENV !== "production") {
      const at = new URLSearchParams(window.location.search).get("at")?.split(",").map(Number);
      if (at?.length === 2 && at.every(Number.isFinite)) [player.x, player.y] = at;
    }
    let levelId: LevelId = "main";
    level = LEVELS.main;
    // dev only: ?floor=upstairs|basement picks the starting floor (pair with ?at=x,y)
    if (process.env.NODE_ENV !== "production") {
      const f = new URLSearchParams(window.location.search).get("floor");
      if (f === "upstairs" || f === "basement" || f === "yard") {
        levelId = f;
        level = LEVELS[f];
      }
    }
    // fade to black, swap floors at the darkest point, fade back in
    const FADE_MS = 400;
    let fade: { start: number; swap: () => void; swapped: boolean } | null = null;
    const goTo = (to: LevelId, at: { x: number; y: number }, dir: Direction) => {
      if (fade) return;
      fade = {
        start: performance.now(),
        swapped: false,
        swap: () => {
          levelId = to;
          level = LEVELS[to];
          player.x = at.x;
          player.y = at.y;
          player.z = 0;
          player.vz = 0;
          player.dir = dir;
          if (snackMode) {
            // a respawn starts everyone over: back on their own floors, nobody chasing, nobody following her
            if (respawning) resetGuards(guards);
            guardsArrive(guards, to, at.x, at.y, performance.now(), !respawning);
            respawning = false;
          }
        },
      };
    };
    const updateFade = (now: number) => {
      if (!fade) return;
      const k = (now - fade.start) / FADE_MS;
      if (k >= 1 && !fade.swapped) {
        fade.swap();
        fade.swapped = true;
      }
      if (k >= 2) fade = null;
    };
    // doors between areas: a bobbing arrow shows where they are; a sign pops up when you're close
    const DOORS: { level: LevelId; r: { x: number; y: number; w: number; h: number }; up: boolean; label: string }[] = [
      { level: "main", r: PATIO_DOORS, up: true, label: "🌲 Backyard" },
      { level: "basement", r: BASEMENT_TO_YARD, up: true, label: "🌲 Backyard" },
      { level: "yard", r: YARD_TO_MAIN, up: false, label: "🏠 Inside (main floor)" },
      { level: "yard", r: YARD_TO_BASEMENT, up: false, label: "🏠 Basement" },
    ];
    const doorSign = () => {
      for (const d of DOORS) {
        if (d.level !== levelId) continue;
        const cx = d.r.x + d.r.w / 2, cy = d.r.y + d.r.h / 2;
        if (Math.abs(player.x - cx) < d.r.w / 2 + 1.5 && Math.abs(player.y - cy) < 4) return d.label;
      }
      return null;
    };
    const checkStairs = () => {
      if (fade) return;
      if (levelId === "main") {
        if (inRect(player.x, player.y, STAIRS_UP)) goTo("upstairs", ARRIVE_UPSTAIRS, "left");
        else if (inRect(player.x, player.y, STAIRS_DOWN)) goTo("basement", ARRIVE_BASEMENT, "left");
        else if (inRect(player.x, player.y, PATIO_DOORS)) goTo("yard", ARRIVE_FROM_MAIN, "up");
      } else if (levelId === "upstairs" && inRect(player.x, player.y, STAIRS_BACK_DOWN)) {
        goTo("main", FROM_UPSTAIRS, "left");
      } else if (levelId === "basement" && inRect(player.x, player.y, STAIRS_BACK_UP)) {
        goTo("main", FROM_BASEMENT, "left");
      } else if (levelId === "basement" && inRect(player.x, player.y, BASEMENT_TO_YARD)) {
        goTo("yard", ARRIVE_FROM_BASEMENT, "up");
      } else if (levelId === "yard" && inRect(player.x, player.y, YARD_TO_MAIN)) {
        goTo("main", FROM_YARD, "down");
      } else if (levelId === "yard" && inRect(player.x, player.y, YARD_TO_BASEMENT)) {
        goTo("basement", FROM_YARD_TO_BASEMENT, "down");
      }
    };
    const held = new Set<string>();
    // ---- the ending: Tess senses something out back → runs to the backyard → the family is there → Bigfoot
    const phoebeStill = makeBuddy(SCENE.phoebe.x, SCENE.phoebe.y); // Phoebe standing beside Tess in the final scene
    let ending: "none" | "sense" | "toYard" | "scene" = "none";
    let endAt = 0, sceneAt = 0, theEnd = false;
    const allFound = () => peas.every((p) => p.eaten) && baconCount >= givers.length;
    const updateEnding = (dt: number, now: number) => {
      if (snackMode) return;
      if (ending === "none") {
        if (allFound() && !fade && poopAt === null && now >= squatUntil) {
          ending = "sense";
          endAt = now;
          held.clear();
        }
        return;
      }
      if (ending === "sense") {
        // ears up: she hops and barks at something only she can hear
        if (player.z <= 0.01 && player.vz === 0 && now - endAt > 500) player.vz = 7;
        if (now - endAt > 500 && Math.floor((now - endAt) / 450) !== Math.floor((now - endAt - dt * 1000) / 450)) playBark();
        if (now - endAt > 2200 && !fade) {
          ending = "toYard";
          goTo("yard", SCENE.tess, "right"); // she bolts out back: fade, and she's on the lawn by the family
        }
        return;
      }
      if (ending === "toYard") {
        if (fade || levelId !== "yard") return;
        ending = "scene";
        sceneAt = now;
        player.dir = "right"; // looking toward the shed
        player.walk = 0;
        return;
      }
      // the scene: Bigfoot lumbers out and stares at the camera; then "Merry Christmas"
      const bf = bigfootAt(now - sceneAt);
      if (bf.seen && Math.floor((now - sceneAt) / 300) !== Math.floor((now - sceneAt - dt * 1000) / 300) && now - sceneAt < bf.seenAt + 900) playBark();
      if (!theEnd && now - sceneAt > bf.endAt) {
        theEnd = true;
        onPeaDoneRef.current?.(); // finished Pea Hunt: unlocks Snack Thief
        setTheEndShown(true);
      }
    };
    let shownSign: string | null = null;
    let zoom = 3; // screen pixels per art pixel (integer keeps pixels crisp)
    let last = performance.now();

    // Sasquatch wandering the backyard between random spots, pausing at each
    const AREA = SQUATCH_AREA;
    const squatch = { x: 66, y: 22, tx: 66, ty: 22, facing: 1 as 1 | -1, walk: 0, restUntil: 0, front: false, lastFront: 0 };
    const updateSquatch = (dt: number, now: number) => {
      // he turns to face you at least every 3 seconds: stop where he is and pose
      if (squatch.front) squatch.lastFront = now;
      else if (now - squatch.lastFront > 3000) {
        squatch.tx = squatch.x;
        squatch.ty = squatch.y;
        squatch.restUntil = now + 1200 + Math.random() * 800;
        squatch.front = true;
        squatch.lastFront = now;
      }
      const dx = squatch.tx - squatch.x, dy = squatch.ty - squatch.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.1) {
        squatch.walk = 0;
        if (!squatch.restUntil) {
          squatch.restUntil = now + 1000 + Math.random() * 2500;
          squatch.front = Math.random() < 0.4; // sometimes he turns to face you
        }
        if (now >= squatch.restUntil) {
          squatch.tx = AREA.x1 + Math.random() * (AREA.x2 - AREA.x1);
          squatch.ty = AREA.y1 + Math.random() * (AREA.y2 - AREA.y1);
          squatch.restUntil = 0;
          squatch.front = false;
        }
        return;
      }
      const step = Math.min(dist, 1.8 * dt); // slow, heavy lumber
      squatch.x += (dx / dist) * step;
      squatch.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.05) squatch.facing = dx > 0 ? 1 : -1;
      squatch.walk += step * 0.55 || 0.01; // long strides
    };

    // little fox: dashes quickly between spots at the back of the yard, then sits a moment
    const fox = { x: 70, y: 8, tx: 70, ty: 8, facing: 1 as 1 | -1, walk: 0, restUntil: 0 };
    const updateFox = (dt: number, now: number) => {
      const dx = fox.tx - fox.x, dy = fox.ty - fox.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.1) {
        fox.walk = 0;
        if (!fox.restUntil) fox.restUntil = now + 400 + Math.random() * 1600;
        if (now >= fox.restUntil) {
          fox.tx = FOX_AREA.x1 + Math.random() * (FOX_AREA.x2 - FOX_AREA.x1);
          fox.ty = FOX_AREA.y1 + Math.random() * (FOX_AREA.y2 - FOX_AREA.y1);
          fox.restUntil = 0;
        }
        return;
      }
      const stepLen = Math.min(dist, 9 * dt); // quick little dashes
      fox.x += (dx / dist) * stepLen;
      fox.y += (dy / dist) * stepLen;
      if (Math.abs(dx) > 0.05) fox.facing = dx > 0 ? 1 : -1;
      fox.walk += stepLen * 1.2 || 0.01;
    };

    // Characters who give the dog bacon: walk up, they offer a treat, bark, they drop one.
    const garit = makeGarit();
    const buddy = makeBuddy(20, 14); // runs around the great room on the main floor
    // Mom farts ~4 s after she comes into view (then every 15 s while you stay)
    let momOnScreen = false;
    let momFartAt: number | null = null;
    let momFartStart = -1e9;
    const bubba = makeBubba();
    type Giver = {
      name: string; portrait: string;
      level: LevelId; pos: () => { x: number; y: number }; gave: boolean; thanksUntil: number;
      saying: () => string | null;
    };
    const givers: Giver[] = [
      { name: "Garit", portrait: "/portraits/garit-head.png", level: "yard", pos: () => garit, gave: false, thanksUntil: 0, saying: () => garit.saying },
      { name: "Bubba", portrait: "/portraits/bubba-head.png", level: "main", pos: () => bubba, gave: false, thanksUntil: 0, saying: () => null },
      { name: "Mom", portrait: "/portraits/mom-head.png", level: "main", pos: () => MOM_SPOT, gave: false, thanksUntil: 0, saying: () => null },
      { name: "Nic", portrait: "/portraits/nick-head.png", level: "upstairs", pos: () => NICK_SPOT, gave: false, thanksUntil: 0, saying: () => null },
      { name: "Dad", portrait: "/portraits/dad-head.png", level: "yard", pos: () => DAD_SPOT, gave: false, thanksUntil: 0, saying: () => null },
    ];
    /** Bacon flying from whoever gave it straight to the dog. */
    const flying: { x: number; y: number; start: number; level: LevelId }[] = [];
    const FLY_MS = 550;
    let shownDialog = "";
    let baconCount = 0;
    const near = (g: Giver) => {
      if (snackMode) return false; // nobody hands out bacon in Snack Thief
      const p = g.pos();
      return g.level === levelId && Math.hypot(player.x - p.x, player.y - p.y) < TREAT_RADIUS;
    };
    const nearGarit = () => near(givers[0]);
    const onBark = () => {
      for (const g of givers) {
        if (!near(g) || g.gave) continue;
        g.gave = true;
        g.thanksUntil = performance.now() + 1800;
        const p = g.pos();
        flying.push({ x: p.x, y: p.y, start: performance.now(), level: levelId });
      }
    };
    const updateBacon = (now: number) => {
      for (let i = flying.length - 1; i >= 0; i--) {
        if (now - flying[i].start >= FLY_MS) { // reached her mouth
          flying.splice(i, 1);
          baconCount++;
          playMunch();
          pushHud();
        }
      }
      // dialog box with the speaker's portrait while she's near someone
      if (ending !== "none" || snackMode) return; // the ending (or getting caught) owns the dialog box
      const g = givers.find((gv) => near(gv) || (gv.level === levelId && now < gv.thanksUntil));
      const text = !g ? "" : now < g.thanksUntil ? "Here you go!" : g.gave ? "No more treats" : "Want a treat?";
      const key = g ? `${g.name}|${text}` : "";
      if (key !== shownDialog) {
        shownDialog = key;
        setDialog(g ? { name: g.name, portrait: g.portrait, text } : null);
      }
    };

    // pea / poop state
    const peas = (snackMode ? [] : PEA_SPOTS).map((p, i) => ({ ...p, z: p.z ?? 0, eaten: false, phase: i * 1.7 }));
    const poops: { x: number; y: number; level: LevelId }[] = [];
    const pops: { x: number; y: number; at: number }[] = [];
    const splashes: { x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number }[] = [];
    let bar = 0;
    let poopAt: number | null = null; // when the countdown runs out
    let squatUntil = 0;
    let shownSeconds: number | null = null;
    const pushHud = () => setHud({
      bar, secondsLeft: shownSeconds, eaten: peas.filter((p) => p.eaten).length, total: peas.length,
      bacon: baconCount, baconTotal: givers.length,
    });

    // --- pooping where everyone can see it
    let scoot: { x: number; y: number; until: number; manual: boolean } | null = null;
    /** manual = pressed P: poop without touching the pea tummy. */
    const doPoop = (now: number, manual: boolean) => {
      squatUntil = now + SQUAT_MS;
      const back = { up: [0, 0.6], down: [0, -0.3], left: [0.9, 0], right: [-0.9, 0] }[player.dir];
      poops.push({ x: player.x + back[0], y: player.y + back[1], level: levelId });
      playPoop();
      scoot = null;
      if (!manual) {
        poopAt = null;
        shownSeconds = null;
        bar = 0;
        pushHud();
      }
    };
    /** Scoot somewhere visible if walls or furniture would hide her, then poop. */
    const startPoop = (now: number, manual: boolean) => {
      const spot = findVisibleSpot(player.x, player.y);
      if (spot) scoot = { ...spot, until: now + 1500, manual };
      else doPoop(now, manual);
    };
    /** Would something drawn in front of her (a wall face or tall furniture) cover the dog at (x, y)? */
    const covered = (x: number, y: number) => level.solids.some((s) =>
      !s.flat && s.y + s.h > y + FOOT_H / 2 &&
      x + 1.2 > s.x && x - 1.2 < s.x + s.w && // horizontal overlap with her sprite (+ poop behind)
      s.y - s.height < y && s.y + s.h > y - 3); // its drawn height reaches up over her
    /** Nearest open, visible spot she can walk straight to; null if she's already fine. */
    const findVisibleSpot = (x: number, y: number) => {
      if (!covered(x, y)) return null;
      for (let r = 0.75; r <= 8; r += 0.5) {
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
          if (blocked(tx, ty, 0) || covered(tx, ty)) continue;
          let clear = true;
          for (let i = 1; i <= 8 && clear; i++) {
            if (blocked(x + ((tx - x) * i) / 8, y + ((ty - y) * i) / 8, 0)) clear = false;
          }
          if (clear) return { x: tx, y: ty };
        }
      }
      return null;
    };

    const updatePeas = (now: number) => {
      for (const p of peas) {
        if (p.eaten || bar >= PEAS_PER_POOP || p.level !== levelId) continue;
        if (Math.hypot(p.x - player.x, p.y - player.y) < EAT_RADIUS && Math.abs(player.z - p.z) < 0.7) {
          p.eaten = true;
          bar++;
          pops.push({ x: p.x, y: p.y, at: now });
          playMunch();
          if (bar >= PEAS_PER_POOP) poopAt = now + POOP_COUNTDOWN_MS;
          pushHud();
        }
      }
      if (poopAt !== null) {
        const secs = Math.max(0, Math.ceil((poopAt - now) / 1000));
        if (secs !== shownSeconds) {
          shownSeconds = secs;
          pushHud();
        }
        if (now >= poopAt && !scoot && player.z <= groundAt(player.x, player.y, player.z) + 0.01) {
          startPoop(now, false);
        }
      }
    };

    // ---- Snack Thief: snacks to sneak, guards, lives
    const snacks = SNACK_SPOTS.map((s, i) => ({ ...s, z: s.z ?? 0, eaten: false, phase: i * 1.7 }));
    // Pea Hunt stars Tess; in Snack Thief you play her sister Phoebe (the second dog's sprite)
    const phoebe = makeBuddy(0, 0);
    const drawPlayerDog = (x: number, y: number, dir: Direction, walk: number) => {
      if (!snackMode) return drawDoodle(ctx, x, y, dir, walk);
      phoebe.dir = dir;
      phoebe.walk = walk;
      drawBuddy(ctx, phoebe, x, y);
    };
    if (snackMode) setGuardLevel(snackLevel); // first: it picks this level's patrol routes for makeGuards
    const guards: Guard[] = snackMode ? makeGuards() : [];
    let respawning = false; // set during the fade back to her bed after a catch (or a retry)
    if (snackMode) guardsArrive(guards, levelId, player.x, player.y, performance.now()); // a safe start, too
    let lives = maxLives;
    let caught: { until: number } | null = null; // frozen with the dialog up, then respawn
    let invulnUntil = 0;
    let snackOver: "won" | "lost" | null = null;
    // level timer: starts on the first movement key, runs on real time, but not while caught or fading back to bed
    let timerOn = false, timerMs = 0, shownTenths = -1;
    const tickTimer = (realDt: number) => {
      if (!snackMode || !timerOn || snackOver || caught || respawning) return;
      timerMs += realDt;
      if (Math.floor(timerMs / 100) !== shownTenths) {
        shownTenths = Math.floor(timerMs / 100);
        setTimerMs(timerMs);
      }
    };
    let onScreen = { x1: -1e9, y1: -1e9, x2: 1e9, y2: 1e9 }; // the part of the floor visible on screen (feet), set each frame
    const world = (now: number): GuardWorld => ({ level: levelId, px: player.x, py: player.y, pz: player.z, blockedOn, now, view: onScreen });
    const pushSnackHud = () => setSnackHud({ eaten: snacks.filter((s) => s.eaten).length, total: snacks.length, lives });
    const winSnacks = () => {
      snackOver = "won";
      held.clear();
      setTimerMs(timerMs);
      setWinMs(Math.round(timerMs));
      setSnackEnd("won");
      onLevelWonRef.current?.(snackLevel);
    };
    const updateSnacks = (dt: number, now: number) => {
      if (!snackMode || snackOver) return;
      for (const s of snacks) {
        if (s.eaten || s.level !== levelId) continue;
        if (Math.hypot(s.x - player.x, s.y - player.y) < EAT_RADIUS && Math.abs(player.z - s.z) < 0.7) {
          s.eaten = true;
          pops.push({ x: s.x, y: s.y, at: now });
          playMunch();
          pushSnackHud();
        }
      }
      if (snacks.every((s) => s.eaten)) return winSnacks();
      if (caught) {
        if (now < caught.until) return;
        caught = null;
        setDialog(null);
        lives--;
        pushSnackHud();
        if (lives <= 0) {
          snackOver = "lost";
          setSnackEnd("lost");
          return;
        }
        respawning = true;
        goTo("main", START, "down"); // back to her dog bed
        resetGuards(guards);
        invulnUntil = now + FADE_MS * 2 + INVULN_MS;
        return;
      }
      if (respawning) return; // frozen while the screen fades back to her bed
      const by = updateGuards(guards, dt, world(now));
      if (by && !fade && now >= invulnUntil) {
        caught = { until: now + CAUGHT_MS };
        held.clear();
        player.walk = 0;
        // scared poopless... well, not quite: she leaves a little present where she got caught
        const back = { up: [0, 0.6], down: [0, -0.3], left: [0.9, 0], right: [-0.9, 0] }[player.dir];
        poops.push({ x: player.x + back[0], y: player.y + back[1], level: levelId });
        playPoop();
        setDialog(PORTRAIT[by.name]
          ? { name: by.name, portrait: `/portraits/${PORTRAIT[by.name]}-head.png`, text: "Phoebe! No!" }
          : { name: by.name, portrait: "", text: "RRRAAWWRR!" }); // a Sasquatch got her
      }
    };
    let overItem = 0;
    const retrySnacks = () => {
      overItem = 0;
      setOverItem(0);
      for (const s of snacks) s.eaten = false;
      poops.length = 0; // a fresh try: clean floors
      lives = maxLives;
      snackOver = null;
      invulnUntil = 0;
      timerOn = false;
      timerMs = 0;
      shownTenths = -1;
      setTimerMs(0);
      setSnackEnd(null);
      pushSnackHud();
      resetGuards(guards);
      respawning = true;
      goTo("main", START, "down");
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      zoom = Math.max(2, Math.round(canvas.width / (VIEW_FEET * P)));
      // dev only: ?zoom=N forces the zoom (e.g. 1 or 2 to see a whole floor)
      const forced = process.env.NODE_ENV !== "production" && Number(new URLSearchParams(window.location.search).get("zoom"));
      if (forced) zoom = forced;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudio();
      if (paused) { // pause menu: Up/Down choose, Space/Enter pick, Esc resumes
        e.preventDefault();
        if (e.repeat) return;
        if (e.key === "Escape") return resume();
        if (["ArrowUp", "w", "W"].includes(e.key)) pauseItem = (pauseItem + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length;
        else if (["ArrowDown", "s", "S"].includes(e.key)) pauseItem = (pauseItem + 1) % PAUSE_ITEMS.length;
        else if (e.code === "Space" || e.key === "Enter") {
          const item = PAUSE_ITEMS[pauseItem];
          if (item === "resume") return resume();
          if (item === "restart") return onRestartRef.current?.();
          if (item === "quit") return onMenuRef.current?.();
          if (item === "sound") setMuted(toggleMute());
        }
        setPauseMenu(pauseItem);
        return;
      }
      if (e.key === "Escape" && !snackOver && !e.repeat) { // Esc pauses
        e.preventDefault();
        return pause();
      }
      if (snackOver) {
        if (e.repeat) return;
        if (snackOver === "lost") { // GAME OVER menu: Try again / Back to menu
          if (["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) {
            e.preventDefault();
            overItem = 1 - overItem;
            setOverItem(overItem);
          } else if (e.code === "Space" || e.key === "Enter") {
            e.preventDefault();
            if (overItem === 0) retrySnacks();
            else onMenuRef.current?.();
          } else if (e.key === "Escape") onMenuRef.current?.();
          return;
        }
        if (e.code === "Space" && !e.repeat) {
          e.preventDefault();
          if (snackLevel < 6) onNextRef.current?.(); // on to the next level (beating 5 unlocks the secret 6)
          else onMenuRef.current?.();
        } else if (e.key === "Escape") {
          onMenuRef.current?.();
        }
        return;
      }
      if (caught && e.code === "Space") { e.preventDefault(); return; }
      if (theEnd && (e.code === "Space" || e.key === "Escape") && !e.repeat) { // the end: back to the menu
        e.preventDefault();
        onMenuRef.current?.();
        return;
      }
      if (ending !== "none") { e.preventDefault(); return; } // the dogs are busy now
      if (e.key === "\\" && !e.repeat && snackMode) { // secret test shortcut: eat every snack
        for (const s of snacks) s.eaten = true;
        pushSnackHud();
        return;
      }
      if (e.key === "\\" && !e.repeat) { // secret test shortcut: find every pea and treat at once
        for (const p of peas) p.eaten = true;
        for (const g of givers) g.gave = true;
        baconCount = givers.length;
        bar = 0;
        poopAt = null;
        shownSeconds = null;
        pushHud();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        const g = groundAt(player.x, player.y, player.z);
        if (e.repeat) return;
        playBark(); // every press barks, even mid-air
        onBark();
        if (snackMode) startleGuards(guards, world(performance.now()));
        if (player.z <= g + 0.01 && performance.now() >= squatUntil) player.vz = JUMP_V;
        return;
      }
      if ((e.key === "f" || e.key === "F") && !e.repeat) { // F toggles full screen
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
        return;
      }
      if ((e.key === "m" || e.key === "M") && !e.repeat) {
        setMuted(toggleMute()); // M mutes / unmutes all sound
        return;
      }
      // quick travel: 1 main floor, 2 second floor, 3 backyard, 0 basement
      const jump = { "1": ["main", START, "down"], "2": ["upstairs", ARRIVE_UPSTAIRS, "left"],
        "3": ["yard", ARRIVE_FROM_MAIN, "up"], "0": ["basement", ARRIVE_BASEMENT, "left"] } as const;
      if (e.key in jump && !e.repeat && !snackMode) {
        const [to, at, dir] = jump[e.key as keyof typeof jump];
        scoot = null;
        goTo(to, at, dir);
        return;
      }
      if ((e.key === "p" || e.key === "P") && !e.repeat && !snackMode) {
        const now = performance.now();
        const onGround = player.z <= groundAt(player.x, player.y, player.z) + 0.01;
        if (onGround && !scoot && now >= squatUntil) startPoop(now, true);
        return;
      }
      if (KEYS[e.key]) {
        timerOn = true;
        held.add(e.key);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.key);
    };
    const onBlur = () => { held.clear(); if (!snackOver && ending === "none") pause(); }; // switched away: pause

    const step = (dt: number, now: number) => {
      // jumping / falling: land on the floor or on furniture she's over
      const ground = groundAt(player.x, player.y, player.z);
      if (player.vz !== 0 || player.z > ground) {
        player.vz -= GRAVITY * dt;
        player.z += player.vz * dt;
        if (player.z <= ground) {
          player.z = ground;
          player.vz = 0;
          // plopped into the hot tub: slide to the middle, sit, and splash
          const tub = tubUnder(player.x, player.y, player.z);
          if (tub) {
            player.x = tub.x + tub.w / 2;
            player.y = tub.y + tub.h / 2;
            player.dir = "down";
            for (let i = 0; i < 18; i++) {
              const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
              splashes.push({ x: player.x, y: player.y, z: tub.height, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: 4 + Math.random() * 5, born: now });
            }
          }
        }
      }
      // in the hot tub: pressing any direction hops her out that way
      if (tubUnder(player.x, player.y, player.z) && player.vz === 0 && held.size > 0) player.vz = JUMP_V * 0.8;
      if (now < squatUntil) {
        player.walk = 0;
        return;
      }
      if (scoot) {
        // walking herself to a visible spot, ignoring the keys
        const sx = scoot.x - player.x, sy = scoot.y - player.y;
        const d = Math.hypot(sx, sy);
        if (d < 0.15 || now > scoot.until) {
          doPoop(now, scoot.manual);
          return;
        }
        const stepLen = Math.min(d, SPEED * dt);
        player.x += (sx / d) * stepLen;
        player.y += (sy / d) * stepLen;
        player.dir = Math.abs(sx) > Math.abs(sy) ? (sx < 0 ? "left" : "right") : sy < 0 ? "up" : "down";
        player.walk += stepLen * STEPS_PER_FOOT;
        return;
      }
      let dx = 0, dy = 0;
      held.forEach((k) => { dx += KEYS[k][0]; dy += KEYS[k][1]; });
      if (!dx && !dy) {
        player.walk = 0;
        return;
      }
      if (dx) player.dir = dx < 0 ? "left" : "right";
      else player.dir = dy < 0 ? "up" : "down";
      const len = Math.hypot(dx, dy);
      const speed = SPEED * 1.8; // always running
      const mx = (dx / len) * speed * dt, my = (dy / len) * speed * dt;
      // resolve each axis separately so you slide along walls
      if (!blocked(player.x + mx, player.y, player.z)) player.x += mx;
      if (!blocked(player.x, player.y + my, player.z)) player.y += my;
      player.walk += speed * dt * STEPS_PER_FOOT;
    };

    /** "Ruh roh!" speech bubble over the dog while the poop countdown runs. */
    const drawBubble = (now: number) => {
      const text = "Ruh roh!";
      ctx.font = "bold 7px monospace";
      const tw = Math.ceil(ctx.measureText(text).width);
      const shake = Math.round(Math.sin(now / 40) * 0.6);
      const w = tw + 8, h = 11;
      const x = Math.round(player.x * P) - Math.round(w / 2) + shake;
      const y = Math.round((player.y - player.z) * P) - 28 - h;
      ctx.fillStyle = "#2a1c1c";
      ctx.fillRect(x - 1, y, w + 2, h);
      ctx.fillRect(x, y - 1, w, h + 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, w, h);
      // tail pointing down at her head
      const tx = Math.round(player.x * P) - 2;
      ctx.fillStyle = "#2a1c1c";
      ctx.fillRect(tx - 1, y + h, 5, 2);
      ctx.fillRect(tx, y + h + 2, 3, 1);
      ctx.fillRect(tx + 1, y + h + 3, 1, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(tx, y + h - 1, 3, 2);
      ctx.fillRect(tx + 1, y + h + 1, 1, 1);
      ctx.fillStyle = "#7a4a1c";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(text, x + 4, y + 2);
      ctx.textBaseline = "alphabetic";
    };

    const draw = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#0f2419";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // camera: centered on the player, clamped to the house (+ padding)
      const viewW = canvas.width / zoom, viewH = canvas.height / zoom;
      // Snapped to whole art pixels, the same grid the sprites snap to, so the
      // player doesn't jitter against the house while the camera scrolls.
      // Built from the dog's own rounded pixel so she never shifts against the camera,
      // even moving diagonally when x and y cross pixel boundaries on different frames.
      const camX = clamp(Math.round(player.x * P) - Math.round(viewW / 2), -PAD * P, Math.round((level.width + PAD) * P - viewW));
      const camY = clamp(Math.round(player.y * P) - Math.round(viewH / 2), -PAD * P, Math.round((level.depth + PAD) * P - viewH));
      const mx = MOM_SPOT.x * P, my = MOM_SPOT.y * P;
      // she counts as in view only when her whole sprite is well inside the screen
      const m = 12;
      momOnScreen = !snackMode && ending === "none" && levelId === "main" && mx - 12 > camX + m && mx + 12 < camX + viewW - m &&
        my - 36 > camY + m && my < camY + viewH - m;
      onScreen = { x1: camX / P, y1: camY / P, x2: (camX + viewW) / P, y2: (camY + viewH) / P };
      ctx.setTransform(zoom, 0, 0, zoom, -camX * zoom, -camY * zoom);
      ctx.imageSmoothingEnabled = false;

      level.ground(ctx);
      for (const s of level.solids) if (s.flat) drawSolid(ctx, s);
      // y-sort by front edge so the player walks behind/in front of things
      const items: { depth: number; draw: () => void }[] = level.solids.filter((s) => !s.flat).map((s) => ({
        depth: s.y + s.h, draw: () => drawSolid(ctx, s),
      }));
      if (levelId === "yard" && !snackMode && ending !== "toYard" && ending !== "scene") {
        items.push({
          depth: garit.y,
          draw: () => drawGarit(ctx, garit.x * P, garit.y * P, garit.dir, garit.walk),
        });
        items.push({ depth: garit.ball.y + 0.01, draw: () => drawBall(ctx, garit.ball.x * P, garit.ball.y * P, garit.ball.z) });
      }
      if (levelId === "yard") {
        items.push({ depth: fox.y, draw: () => drawFox(ctx, fox.x * P, fox.y * P, fox.facing, fox.walk, now) });
        // (no wandering Sasquatch: in Pea Hunt he is the ending's surprise, in Snack Thief the Sasquatches are guards)
      }
      if (levelId === "main") {
        // when she's up on furniture, draw her after it (same rule as the player)
        let bd = buddy.y + 0.35;
        const bb = footBox(buddy.x, buddy.y);
        for (const sol of level.solids) {
          if (sol.kind === "furniture" && sol.height <= buddy.z + 0.05 && overlaps(bb, sol)) bd = Math.max(bd, sol.y + sol.h + 0.01);
        }
        items.push({
          depth: bd,
          draw: () => snackMode
            ? drawDoodle(ctx, buddy.x * P, (buddy.y - buddy.z) * P, buddy.dir, buddy.walk)
            : drawBuddy(ctx, buddy, buddy.x * P, buddy.y * P),
        });
      }
      for (const b of flying) {
        if (b.level !== levelId) continue;
        // arc from the giver's hands to the dog
        const k = Math.min(1, (now - b.start) / FLY_MS);
        const fx = b.x + (player.x - b.x) * k, fy = b.y + (player.y - b.y) * k;
        const lift = 2.2 + Math.sin(k * Math.PI) * 2;
        items.push({ depth: 1e6, draw: () => drawBacon(ctx, fx * P, (fy - lift) * P, now) });
      }
      const gathered = ending === "toYard" || ending === "scene"; // everyone's out back now
      if (levelId === "yard" && gathered) {
        items.push(...yardSceneItems(ctx, P, ending === "scene" ? now - sceneAt : 0));
        if (ending === "scene") { // Phoebe races out right behind Tess
          const ph = phoebeAt(now - sceneAt);
          phoebeStill.dir = ph.dir;
          phoebeStill.walk = ph.running ? ph.walk : 0;
          items.push({ depth: ph.y, draw: () => drawBuddy(ctx, phoebeStill, ph.x * P, ph.y * P) });
        }
      }
      if (levelId === "main" && !gathered && !snackMode) {
        items.push({ depth: 7.8, draw: () => drawMom(ctx, MOM_SPOT.x * P, MOM_SPOT.y * P, now, momFartStart) });
      }
      if (levelId === "upstairs" && !snackMode) {
        items.push({ depth: NICK_SPOT.y + 0.5, draw: () => drawNick(ctx, NICK_SPOT.x * P, NICK_SPOT.y * P, now) });
      }
      if (levelId === "main" && !gathered && !snackMode) {
        const riding = !near(givers[1]);
        items.push({ depth: bubba.y, draw: () => drawBubba(ctx, bubba, bubba.x * P, bubba.y * P, now, riding) });
      }
      if (levelId === "yard" && !snackMode && !gathered) {
        items.push({ depth: DAD_SPOT.y, draw: () => drawDad(ctx, DAD_SPOT.x * P, DAD_SPOT.y * P, now) });
        items.push({ depth: DAD_SPOT.y - 0.5, draw: () => drawGolfBall(ctx, P, now) });
      }
      for (const d of DOORS) {
        if (d.level !== levelId) continue;
        const bob = Math.round(Math.sin(now / 250) * 2);
        const ax = Math.round((d.r.x + d.r.w / 2) * P);
        // inside: the arrow floats just in front of the door, pointing out; outside: just above it, pointing in
        const ay = Math.round((d.up ? d.r.y + 1.4 : d.r.y - 1.2) * P) + (d.up ? bob : -bob);
        items.push({ depth: 1e6, draw: () => drawDoorArrow(ctx, ax, ay, d.up) });
      }
      for (const p of poops) {
        // if something in front would hide it, draw it on top so it's always visible
        if (p.level === levelId) {
          items.push({ depth: covered(p.x, p.y) ? 1e6 : p.y, draw: () => drawPoop(ctx, p.x * P, p.y * P, now) });
        }
      }
      for (const p of peas) {
        if (!p.eaten && p.level === levelId) {
          // raised peas sort in front of the furniture they sit on
          const depth = p.z > 0 ? p.y + 10 : p.y;
          items.push({ depth, draw: () => drawPea(ctx, p.x * P, (p.y - p.z) * P, now, p.phase) });
        }
      }
      for (const s of snacks) {
        if (snackMode && !s.eaten && s.level === levelId) {
          const depth = s.z > 0 ? s.y + 10 : s.y;
          items.push({ depth, draw: () => drawSnack(ctx, s.x * P, (s.y - s.z) * P, now, s.kind, s.phase) });
        }
      }
      for (const it of guardDrawItems(guards, levelId, P, now)) items.push({ depth: it.depth, draw: () => it.draw(ctx) });
      // when she's up on furniture, draw her after it
      let depth = player.y + FOOT_H / 2;
      const box = footBox(player.x, player.y);
      for (const s of level.solids) {
        if (s.kind === "furniture" && s.height <= player.z + 0.05 && overlaps(box, s)) {
          depth = Math.max(depth, s.y + s.h + 0.01);
        }
      }
      const groundZ = groundAt(player.x, player.y, player.z);
      items.push({
        depth,
        draw: () => {
          if (now < invulnUntil && Math.floor(now / 110) % 2) return; // blinking after a respawn
          if (player.z > groundZ + 0.05) {
            // shadow left on whatever is below her
            const sx = Math.round(player.x * P), sy = Math.round((player.y - groundZ) * P);
            ctx.fillStyle = "rgba(40,25,10,0.25)";
            ctx.fillRect(sx - 5, sy - 1, 10, 2);
          }
          const airborne = player.z > groundZ + 0.05;
          const tub = !airborne && tubUnder(player.x, player.y, player.z);
          if (tub) {
            // sitting in the hot tub: sunk down, with the water covering her below the waterline
            const fx = Math.round(player.x * P), fy = Math.round((player.y - player.z) * P);
            drawPlayerDog(fx, fy + 7, "down", 0);
            const wl = fy - 4; // waterline
            ctx.fillStyle = "#4fb6dd";
            ctx.fillRect(fx - 10, wl, 20, fy + 9 - wl);
            ctx.fillStyle = "#7fd3f0";
            ctx.fillRect(fx - 9, wl, 18, 1);
            const r = Math.round((now / 120) % 6); // ripple ring around her
            ctx.fillStyle = "rgba(220,245,255,0.8)";
            ctx.fillRect(fx - 8 - r, wl + 2, 2, 1);
            ctx.fillRect(fx + 6 + r, wl + 2, 2, 1);
          } else {
            // on the stairs: grow a little climbing up, shrink a little going down
            const fl = flightAt(levelId, player.x, player.y);
            const k = fl ? Math.max(0, Math.min(1, (player.x - fl.x0) / (fl.x1 - fl.x0))) : 0;
            const sc = fl ? 1 + fl.grow * k : 1;
            const fx = Math.round(player.x * P), fy = Math.round((player.y - player.z) * P);
            ctx.save();
            ctx.translate(fx, fy);
            ctx.scale(sc, sc);
            drawPlayerDog(0, 0, player.dir, airborne ? 1 : player.walk);
            ctx.restore();
          }
          // splash droplets flying out of the tub
          for (let i = splashes.length - 1; i >= 0; i--) {
            const d = splashes[i], age = (now - d.born) / 1000;
            const z = d.z + d.vz * age - (GRAVITY / 2) * age * age;
            if (z < d.z - 1 || age > 1.2) {
              splashes.splice(i, 1);
              continue;
            }
            ctx.fillStyle = i % 3 ? "#bfe9fb" : "#ffffff";
            ctx.fillRect(Math.round((d.x + d.vx * age) * P), Math.round((d.y + d.vy * age - z) * P), 1, 2);
          }
        },
      });
      items.sort((a, b) => a.depth - b.depth);
      for (const it of items) it.draw();
      level.overlay(ctx, now);
      if (poopAt !== null) drawBubble(now);
      // the ending: Tess hears something ("?!"), and later she and Phoebe are as shocked as everyone
      if (ending === "sense") drawSpeechBubble(ctx, player.x * P, (player.y - player.z) * P - 26, "?!");
      if (ending === "scene" && bigfootAt(now - sceneAt).seen) {
        shock(ctx, player.x * P, player.y * P - 30);
        const ph = phoebeAt(now - sceneAt);
        shock(ctx, ph.x * P, ph.y * P - 30);
      }
      for (const g of givers) {
        if (g.level !== levelId || snackMode) continue;
        const p = g.pos();
        const line = near(g) || now < g.thanksUntil ? null : g.saying(); // treats talk happens in the dialog box
        if (line) drawSpeechBubble(ctx, p.x * P, p.y * P - 36, line);
      }

      if (snackMode && snackLevel === 6) drawLightsOut();

      // "+1" pops rising from eaten peas
      for (let i = pops.length - 1; i >= 0; i--) {
        const age = now - pops[i].at;
        if (age > 700) {
          pops.splice(i, 1);
          continue;
        }
        const x = Math.round(pops[i].x * P), y = Math.round(pops[i].y * P - 16 - age / 50);
        ctx.globalAlpha = 1 - age / 700;
        ctx.fillStyle = "#2f6b24";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.fillText("+1", x + 1, y + 1);
        ctx.fillStyle = "#c8f59a";
        ctx.fillText("+1", x, y);
        ctx.globalAlpha = 1;
      }

      if (fade) {
        const k = (now - fade.start) / FADE_MS; // 0..1 fading out, 1..2 fading in
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, k < 1 ? k : 2 - k)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    };

    // --- level 6 "Lights Out": the house is dark; Phoebe glows a little, snacks glint, and the family carry flashlights
    let dark: HTMLCanvasElement | null = null;
    const drawLightsOut = () => {
      const m = ctx.getTransform();
      dark ??= document.createElement("canvas");
      if (dark.width !== canvas.width || dark.height !== canvas.height) { dark.width = canvas.width; dark.height = canvas.height; }
      const d = dark.getContext("2d")!;
      d.setTransform(1, 0, 0, 1, 0, 0);
      d.clearRect(0, 0, dark.width, dark.height);
      d.setTransform(m);
      d.fillStyle = "rgba(4, 6, 18, 0.9)";
      d.fillRect(-1e5, -1e5, 2e5, 2e5);
      d.globalCompositeOperation = "destination-out";
      const glow = (x: number, y: number, r: number, a: number) => {
        const g = d.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(0,0,0,${a})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        d.fillStyle = g;
        d.beginPath();
        d.arc(x, y, r, 0, Math.PI * 2);
        d.fill();
      };
      glow(player.x * P, (player.y - player.z) * P - 6, 4.5 * P, 1); // Phoebe can see a little around her
      for (const sn of snacks) if (!sn.eaten && sn.level === levelId) glow(sn.x * P, (sn.y - sn.z) * P - 4, 1.3 * P, 0.75);
      const ANG: Record<Direction, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
      const half = (GUARD_TUNING.sightConeDeg / 2) * Math.PI / 180, R = GUARD_TUNING.sightRange * P;
      for (const g of guards) {
        if (g.level !== levelId || g.name === "Sasquatch") continue; // the Sasquatches prowl the yard in the dark, no flashlights
        const gx = g.x * P, gy = g.y * P - 4, a = ANG[g.dir];
        const beam = d.createRadialGradient(gx, gy, 0, gx, gy, R);
        beam.addColorStop(0, "rgba(0,0,0,0.95)");
        beam.addColorStop(0.7, "rgba(0,0,0,0.6)");
        beam.addColorStop(1, "rgba(0,0,0,0)");
        d.fillStyle = beam;
        d.beginPath();
        d.moveTo(gx, gy);
        d.arc(gx, gy, R, a - half, a + half);
        d.closePath();
        d.fill();
        glow(gx, gy - 12, 1.6 * P, 0.7); // the person holding it
      }
      d.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(dark, 0, 0);
      ctx.restore();
    };

    let raf = 0;
    // --- pause (Esc, or when the window loses focus)
    let paused = false, pauseItem = 0;
    const pause = () => {
      if (paused) return;
      paused = true;
      pauseItem = 0;
      held.clear();
      setGarageEngine(false);
      stopMomFart();
      setPauseMenu(0);
    };
    const resume = () => {
      paused = false;
      setPauseMenu(null);
    };
    const loop = (now: number) => {
      if (paused) { // frozen: nothing moves, no time passes
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      tickTimer(Math.max(0, now - last));
      last = now;
      if (!fade && ending === "none" && !caught && !snackOver) step(dt, now);
      else if (ending !== "none") { // keep gravity going for the excited hops
        const g = groundAt(player.x, player.y, player.z);
        if (player.vz !== 0 || player.z > g) {
          player.vz -= GRAVITY * dt;
          player.z = Math.max(g, player.z + player.vz * dt);
          if (player.z <= g) player.vz = 0;
        }
      }
      updateEnding(dt, now);
      checkStairs();
      const sign = flightAt(levelId, player.x, player.y)?.label ?? doorSign();
      if (sign !== shownSign) {
        shownSign = sign;
        setStairSign(sign);
      }
      updateFade(now);
      updatePeas(now);
      updateSnacks(dt, now);
      updateSquatch(dt, now);
      updateFox(dt, now);
      // garage: x 0–31, y 24.5–44.5 on the main floor — Bubba's engine loops while you're in there
      setGarageEngine(!snackMode && ending === "none" && levelId === "main" && player.x < 31 && player.y > 24.5 && player.y < 44.5);
      if (!momOnScreen) {
        if (momFartAt !== null) stopMomFart(); // walked away: no fart sound off screen
        momFartAt = null;
      }
      else if (momFartAt === null) momFartAt = now + 4000;
      else if (now >= momFartAt) {
        momFartStart = now;
        playMomFart();
        momFartAt = now + 15000;
      }
      if (levelId === "main") {
        updateBuddy(buddy, dt, now, blocked, groundAt);
      }
      updateGarit(garit, dt, now, nearGarit());
      updateBubba(bubba, dt, near(givers[1]));
      updateBacon(now);
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    resize();
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    // dev only: ?ending=1 finds everything at once, to check the finale
    if (process.env.NODE_ENV !== "production" && !snackMode && new URLSearchParams(window.location.search).has("ending")) {
      for (const p of peas) p.eaten = true;
      for (const g of givers) g.gave = true;
      baconCount = givers.length;
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      setGarageEngine(false);
    };
  }, [snackMode, mode, maxLives, snackLevel]);

  return (
    <>
      <canvas ref={canvasRef} style={{ display: "block" }} />
      {theEndShown && (
        <div
          style={{
            position: "fixed", left: 0, right: 0, bottom: "5%", display: "flex", justifyContent: "center", zIndex: 15,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              padding: "26px 40px", background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c", boxShadow: "inset 0 0 0 3px #6b4a2e",
              borderRadius: 6, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", textAlign: "center",
            }}
          >
            <div style={{ fontSize: 34, color: "#d9b25c", fontWeight: "bold", textShadow: "3px 3px 0 #8e1b1f" }}>🎄 MERRY CHRISTMAS 🎄</div>
            <div style={{ fontSize: 16, marginTop: 10, opacity: 0.85 }}>love, Taylor, Michael &amp; Bigfoot</div>
            <div style={{ fontSize: 14, color: "#ffd23f", marginTop: 14 }}>🍪 Snack Thief is now unlocked!</div>
            <div style={{ fontSize: 15, marginTop: 14, animation: "blink 1.2s steps(2) infinite" }}>Press SPACE for the menu</div>
            <style>{"@keyframes blink { 50% { opacity: 0.3; } }"}</style>
          </div>
        </div>
      )}
      {pauseMenu !== null && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(10, 14, 30, 0.55)", display: "flex", alignItems: "center",
            justifyContent: "center", zIndex: 20,
          }}
        >
          <div
            style={{
              padding: "22px 34px", background: "rgba(30, 20, 16, 0.96)", border: "4px solid #2a1c1c", boxShadow: "inset 0 0 0 3px #6b4a2e",
              borderRadius: 6, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", minWidth: 300,
            }}
          >
            <div style={{ fontSize: 26, color: "#d9b25c", fontWeight: "bold", textAlign: "center", marginBottom: 14 }}>⏸ Paused</div>
            {PAUSE_ITEMS.map((it, i) => (
              <div
                key={it}
                style={{
                  fontSize: 19, padding: "6px 12px", marginBottom: 4, borderRadius: 4,
                  border: `3px solid ${i === pauseMenu ? "#d9b25c" : "transparent"}`,
                  background: i === pauseMenu ? "rgba(217, 178, 92, 0.12)" : "transparent",
                }}
              >
                {i === pauseMenu ? "▶ " : "  "}
                {it === "resume" ? "Resume" : it === "restart" ? (snackMode ? "Restart level" : "Restart game")
                  : it === "sound" ? `Sound: ${muted ? "Off" : "On"}` : "Quit to menu"}
              </div>
            ))}
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 10, textAlign: "center" }}>Up / Down · Space to pick · Esc to resume</div>
          </div>
        </div>
      )}
      {snackMode ? <SnackHud {...snackHud} level={snackLevel} maxLives={maxLives} ms={timerMs} /> : <PeaHud {...hud} />}
      {snackEnd && (
        <div
          style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", padding: "24px 34px",
            background: "rgba(30, 20, 16, 0.94)", border: "4px solid #2a1c1c", boxShadow: "inset 0 0 0 3px #6b4a2e",
            borderRadius: 6, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", textAlign: "center",
          }}
        >
          <div style={{ fontSize: 26, color: "#d9b25c", fontWeight: "bold", marginBottom: 14 }}>
            {snackEnd === "lost" ? "GAME OVER: Phoebe got caught! 💩"
              : snackLevel < 5 ? `Level ${snackLevel} complete! 🎄`
              : snackLevel === 5 ? "Level 5 complete! 🎄" : "Phoebe beat every level! 🏆🎄"}
          </div>
          {snackEnd === "lost" ? (
            <>
              <div style={{ fontSize: 16, marginBottom: 16, opacity: 0.9 }}>
                You got <b style={{ color: "#ffd23f" }}>{snackHud.eaten} / {snackHud.total}</b> snacks
              </div>
              {["↻ Try again", "⏏ Back to menu"].map((label, i) => (
                <div
                  key={label}
                  style={{
                    fontSize: 20, padding: "6px 14px", marginBottom: 6, borderRadius: 4, textAlign: "left",
                    border: `3px solid ${i === overItem ? "#d9b25c" : "transparent"}`,
                    background: i === overItem ? "rgba(217, 178, 92, 0.12)" : "transparent",
                  }}
                >
                  {i === overItem ? "▶ " : "  "}{label}
                </div>
              ))}
              <div style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>Up / Down · Space to pick · Esc for the menu</div>
            </>
          ) : (
            <>
              <SnackTimes level={snackLevel} ms={winMs} me={me} />
              {snackLevel === 5 && (
                <div style={{ fontSize: 18, color: "#ffd23f", margin: "4px 0 12px", fontWeight: "bold" }}>
                  🔦 Secret level unlocked: Lights Out!
                </div>
              )}
              <div style={{ fontSize: 16, animation: "blink 1.2s steps(2) infinite" }}>
                Press SPACE {snackLevel < 6 ? `for Level ${snackLevel + 1}: ${SNACK_LEVELS[snackLevel].name}` : "for the menu"}
              </div>
              {snackLevel < 6 && SNACK_LEVELS[snackLevel].warn && (
                <div style={{ fontSize: 14, color: "#ff8a7a", marginTop: 10 }}>⚠️ Next up: {SNACK_LEVELS[snackLevel].warn}</div>
              )}
              <div style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>Esc for the menu</div>
            </>
          )}
          <style>{"@keyframes blink { 50% { opacity: 0.3; } }"}</style>
        </div>
      )}
      {dialog && (
        <div
          style={{
            position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)", display: "flex",
            alignItems: "center", gap: 18, padding: "14px 22px 14px 14px", minWidth: 420,
            background: "rgba(30, 20, 16, 0.92)", border: "4px solid #2a1c1c", boxShadow: "inset 0 0 0 3px #6b4a2e",
            borderRadius: 6, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
          }}
        >
          {/* plain <img>: next/image would smooth the tiny pixel-art portraits */}
          {(dialog.name === "Taylor & Michael" ? ["/portraits/michael-head.png", "/portraits/taylor-head.png"] : dialog.portrait ? [dialog.portrait] : []).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src} src={src} alt="" width={120} height={120}
              style={{ imageRendering: "pixelated", objectFit: "contain", padding: 6, border: "3px solid #6b4a2e", background: "#3a5a7a" }}
            />
          ))}
          <div>
            <div style={{ fontSize: 14, color: "#d9b25c", marginBottom: 6, fontWeight: "bold" }}>{dialog.name}</div>
            <div style={{ fontSize: 22 }}>{dialog.text}</div>
            {dialog.text === "Want a treat?" && (
              <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>Bark (Space) to say yes!</div>
            )}
            {dialog.name === "Taylor & Michael" && (
              <div style={{ fontSize: 16, color: "#d9b25c", marginTop: 10, animation: "blink 1.2s steps(2) infinite" }}>
                🎁 Press SPACE to redeem
                <style>{"@keyframes blink { 50% { opacity: 0.3; } }"}</style>
              </div>
            )}
          </div>
        </div>
      )}
      {stairSign && (
        <div
          style={{
            position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)", padding: "8px 18px",
            background: "rgba(30, 20, 16, 0.9)", border: "3px solid #2a1c1c", boxShadow: "inset 0 0 0 2px #6b4a2e",
            borderRadius: 4, color: "#f6ecd6", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", fontSize: 18,
          }}
        >
          {stairSign}
        </div>
      )}
      {muted && (
        <div
          style={{
            position: "fixed", top: 16, right: 16, padding: "6px 10px", background: "rgba(30, 20, 16, 0.82)",
            border: "3px solid #2a1c1c", borderRadius: 4, color: "#f6ecd6",
            fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", fontSize: 13,
          }}
        >
          🔇 Muted (press M)
        </div>
      )}
    </>
  );
}

/** Snack Thief HUD: snacks eaten and lives left. */
function SnackHud({ eaten, total, lives, level, maxLives, ms }: {
  eaten: number; total: number; lives: number; level: number; maxLives: number; ms: number;
}) {
  return (
    <div
      style={{
        position: "fixed", top: 16, left: 16, padding: "10px 14px", background: "rgba(30, 20, 16, 0.82)",
        border: "3px solid #2a1c1c", boxShadow: "inset 0 0 0 2px #6b4a2e", borderRadius: 4, color: "#f6ecd6",
        fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", fontSize: 14, userSelect: "none",
      }}
    >
      <div style={{ marginBottom: 4, color: "#d9b25c" }}>Level {level}</div>
      <div style={{ marginBottom: 4 }}>🍪 Snacks {eaten}/{total}</div>
      <div style={{ marginBottom: 6, fontVariantNumeric: "tabular-nums" }}>⏱ {formatTime(ms)}</div>
      <div style={{ fontSize: 16, letterSpacing: 2 }}>
        {Array.from({ length: maxLives }, (_, i) => (
          <span key={i} style={{ opacity: i < lives ? 1 : 0.25 }}>❤️</span>
        ))}
      </div>
    </div>
  );
}

/** Win overlay: your time, saved to the leaderboard (when logged in), and the level's top 5. */
function SnackTimes({ level, ms, me }: { level: number; ms: number; me: Player | null }) {
  const [state, setState] = useState<{ status: "saving" | "done" | "off"; best?: boolean; top?: TopTime[] }>(
    { status: me ? "saving" : "off" },
  );
  const saving = useRef<ReturnType<typeof saveTime> | null>(null); // one save per win, even if the effect re-runs
  useEffect(() => {
    if (!me) return;
    let live = true;
    saving.current ??= saveTime(level, ms);
    void saving.current.then(async (r) => {
      if (!live) return;
      if (r.data) return setState({ status: "done", best: r.data.best === ms, top: r.data.top });
      // not saved (too quick, logged out, offline): still show the board if we can
      const t = await getTop(level);
      if (live) setState({ status: t.data ? "done" : "off", top: t.data?.top });
    });
    return () => { live = false; };
  }, [level, ms, me]);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 18 }}>Your time ⏱ {formatTime(ms)}</div>
      {state.best && <div style={{ fontSize: 16, color: "#8fe07a", marginTop: 4 }}>⭐ Personal best!</div>}
      {state.status === "saving" && <div style={{ fontSize: 13, opacity: 0.7, marginTop: 6 }}>Saving…</div>}
      {state.top && (
        <div style={{ margin: "12px auto 0", width: 260, textAlign: "left", fontSize: 14 }}>
          <div style={{ color: "#d9b25c", fontWeight: "bold", textAlign: "center", marginBottom: 4 }}>TOP 5 · Level {level}</div>
          {state.top.length === 0 && <div style={{ opacity: 0.6, textAlign: "center" }}>No times yet</div>}
          {state.top.slice(0, 5).map((t, i) => (
            <div
              key={i}
              style={{ display: "flex", justifyContent: "space-between", fontVariantNumeric: "tabular-nums",
                color: t.name === me?.name ? "#ffd86b" : undefined, fontWeight: t.name === me?.name ? "bold" : undefined }}
            >
              <span>{i + 1}. {t.name}</span><span>{formatTime(t.ms)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
