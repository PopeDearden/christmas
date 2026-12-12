// Second floor, measured off the user's Floorplanner export (about 69 × 37 ft).
// Its own coordinate space: (0,0) is the top-left corner of the upstairs plan.
//
//   NW bedroom | full bath | toilet + walk-in closet / master bath | master bedroom
//   ---------------------------- hallway --------------------------------- stairs
//   laundry | SW bedroom | closets | middle bedroom | SE bedroom | loft (sectional + TV)
import type { Floor, Solid } from "./houseMap";
import { OUT, px, rect, type Ctx } from "./art/draw";
import { floorTex, rug } from "./art/tiles";

export const UP_WIDTH = 69;
export const UP_DEPTH = 37.3;

const T = 0.5;
const WALL_H = 2.5;
const wall = (x: number, y: number, w: number, h: number): Solid => ({
  x, y, w, h, kind: "wall", color: "#e9e4da", height: WALL_H, exterior: false,
});
/** Outer south walls: cut low so the rooms stay visible, with siding outside. */
const low = (x: number, y: number, w: number, h: number): Solid => ({
  ...wall(x, y, w, h), height: 1.2, exterior: true,
});
const thing = (
  label: string, x: number, y: number, w: number, h: number, color: string, height: number, art?: string,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label, art });

/** Stairs down: in the east, below the master bedroom, open to the hall on the west. */
export const STAIRWELL = { x: 60.4, y: 16.5, w: 8.1, h: 6.3 };
/** Stepping this far onto the stairs takes you down. */
export const STAIRS_BACK_DOWN = { x: 63, y: 16.5, w: 5.5, h: 6.3 };
/** Where you arrive coming up: on the hall landing just west of the stairs. */
export const ARRIVE_UPSTAIRS = { x: 58.5, y: 19.4 };

export const upFloors: Floor[] = [
  // carpeted bedrooms + walk-in closet
  { x: 0, y: 2.9, w: 18.5, h: 13.1, color: "#c9b79c", tex: "carpet", label: "Bedroom" },
  { x: 33.4, y: 0, w: 17, h: 6.2, color: "#c9b79c", tex: "carpet", label: "Closet" },
  { x: 50.4, y: 0, w: 18.6, h: 16, color: "#b8a6c4", tex: "carpet", label: "Master" },
  { x: 0, y: 24.5, w: 15.6, h: 8.7, color: "#a9c2b0", tex: "carpet", label: "Bedroom" },
  { x: 9, y: 33, w: 6.6, h: 4.3, color: "#a9c2b0", tex: "carpet" },
  { x: 20.4, y: 20.7, w: 16.6, h: 12.5, color: "#c4b08f", tex: "carpet", label: "Bedroom" },
  { x: 20.4, y: 33, w: 7, h: 4.3, color: "#c4b08f", tex: "carpet" },
  { x: 37, y: 20.7, w: 11.8, h: 16.6, color: "#a7b8cc", tex: "carpet", label: "Bedroom" },
  // tiled baths + laundry
  { x: 18.5, y: 2.9, w: 9.1, h: 13.1, color: "#dfe7ec", tex: "smalltile", label: "Bath" },
  { x: 27.6, y: 0, w: 5.8, h: 6.2, color: "#dfe7ec", tex: "smalltile" },
  { x: 27.6, y: 6.2, w: 22.8, h: 9.8, color: "#dfe7ec", tex: "smalltile", label: "Master Bath" },
  { x: 0, y: 16, w: 11, h: 8.5, color: "#ece6d8", tex: "tile", label: "Laundry" },
  // wood hallway, landing and loft
  { x: 11, y: 16, w: 58, h: 4.7, color: "#f3e2b8", tex: "wood" },
  { x: 40.9, y: 12.9, w: 9.5, h: 3.2, color: "#f3e2b8", tex: "wood" },
  { x: 11, y: 20.7, w: 9.4, h: 3.8, color: "#f3e2b8", tex: "wood" },
  { x: 48.8, y: 20.7, w: 20.2, h: 12.5, color: "#f3e2b8", tex: "wood", label: "Loft" },
];

export const upSolids: Solid[] = [
  // ---- outer walls (top wall nudged off y=0 so it skips the first floor's window art)
  wall(0, 2.9, 27.6, T),
  wall(27.6, 0.001, 41.4, T),
  wall(0, 2.9, T, 30.3),
  wall(68.5, 0, T, 33.2),
  // south side steps in and out around the bedrooms' window bays
  low(0, 32.7, 9, T),
  wall(9, 32.7, T, 4.6),
  low(9, 36.8, 18.3, T),
  wall(27.3, 32.7, T, 4.6),
  low(27.3, 32.7, 9.7, T),
  wall(37, 32.7, T, 4.6),
  low(37, 36.8, 11.8, T),
  wall(48.8, 32.7, T, 4.6),
  low(48.8, 32.7, 20.2, T),

  // ---- north rooms
  // NW bedroom: door to the hall near its east end
  wall(0, 16, 13.8, T),
  wall(16.2, 16, 2.3, T),
  wall(18.5, 2.9, T, 13.6),
  // full bath: partition between tub/toilet and the vanity, door to the hall
  wall(18.5, 8.9, 5.6, T),
  wall(26.9, 8.9, 0.7, T),
  wall(18.5, 16, 6.4, T),
  wall(27.6, 0, T, 16.5),
  // toilet room and walk-in closet, doors into the master bath
  wall(33.4, 0, T, 6.2),
  wall(27.6, 6.2, 1.4, T),
  wall(32, 6.2, 3.9, T),
  wall(38.8, 6.2, 11.6, T),
  // master bath: south wall, then steps up around the hall alcove
  wall(27.6, 16, 13.3, T),
  wall(40.9, 12.9, T, 3.6),
  wall(40.9, 12.9, 9.5, T),
  // master bedroom west wall: bath door (9.5–12.9), hall door (13.3–16)
  wall(50.4, 0, T, 9.5),
  wall(50.4, 12.9, T, 0.4),
  wall(50.4, 16, 18.6, T),

  // ---- stairs down (rail on the loft side)
  {
    x: STAIRWELL.x, y: STAIRWELL.y, w: STAIRWELL.w, h: STAIRWELL.h, kind: "furniture",
    color: "#f7f7f7", height: 0, label: "Stairs", art: "stairsDown", collide: false, flat: true,
  },
  { ...wall(60.4, 22.8, 8.1, 0.4), height: 0.9 },

  // ---- south rooms
  // laundry: door on its east side
  wall(11, 16, T, 2),
  wall(11, 20.5, T, 4),
  wall(0, 24.5, 11.9, T),
  // SW bedroom door, then closets
  wall(14.8, 24.5, 0.8, T),
  thing("Closets", 15.6, 24.5, 4.8, 12.3, "#d8cfbf", WALL_H, "closets"),
  // middle bedroom: door at its north-west corner, closet strip along the north
  wall(20.4, 20.7, T, 12.2),
  wall(23.4, 20.7, 13.6, T),
  thing("Closet", 26, 21.2, 11, 2.4, "#d8cfbf", WALL_H, "closets"),
  // SE bedroom: door to the hall, closet in its north-west corner
  wall(37, 20.7, T, 12.2),
  wall(37, 20.7, 7.2, T),
  wall(47.1, 20.7, 1.7, T),
  wall(48.8, 20.7, T, 12.2),
  thing("Closet", 37.5, 21.2, 4.2, 9.1, "#d8cfbf", WALL_H, "closets"),

  // ---- furniture
  // NW bedroom
  thing("Bed", 0.6, 6.4, 6.2, 5, "#5a6b8c", 1.2, "bedW"),
  thing("Nightstand", 0.6, 4.6, 1.4, 1.4, "#3a2a1e", 1),
  thing("Nightstand", 0.6, 11.8, 1.4, 1.4, "#3a2a1e", 1),
  thing("Wardrobe", 14.2, 3.4, 3.8, 3.4, "#2c2420", 2.2),
  // full bath
  thing("Tub", 19, 3.4, 8.1, 2, "#f4f4f4", 1),
  thing("Toilet", 19.5, 6.6, 1.5, 1.7, "#ffffff", 1, "toilet"),
  thing("Vanity", 19, 9.8, 2.6, 5.8, "#f4f4f4", 1.1, "vanity"),
  // toilet room + walk-in closet
  thing("Toilet", 29.5, 0.6, 1.5, 1.7, "#ffffff", 1, "toilet"),
  thing("Dresser", 34, 0.5, 15.9, 1.4, "#6b4a33", 1.4),
  // master bath
  thing("Double Vanity", 41.8, 6.7, 8.2, 2, "#f4f4f4", 1.1, "vanity"),
  thing("Shower", 28.1, 11.2, 5.2, 4.4, "#cfe3ee", 2.2),
  thing("Tub", 34, 12.4, 6, 3.1, "#f8f8f8", 0.9),
  // master bedroom
  thing("Bed", 60.2, 4.6, 7.8, 6.4, "#7a4a6b", 1.2, "bedE"),
  thing("Nightstand", 66.6, 2.6, 1.4, 1.4, "#1f1a18", 1),
  thing("Nightstand", 66.6, 11.6, 1.4, 1.4, "#1f1a18", 1),
  thing("Desk", 50.9, 2.9, 2.3, 5.1, "#5c4330", 0.9, "desk"),
  // laundry
  thing("Washer & Dryer", 0.6, 22.4, 6.6, 1.8, "#e8e8e8", 1.2),
  thing("Shelf", 7.9, 16.6, 2.6, 1.2, "#c9a77a", 1.6),
  // SW bedroom
  thing("Bed", 0.6, 26.8, 6, 4.4, "#c0392b", 1.2, "bedW"),
  thing("Window Seat", 9.5, 35.2, 5.8, 1.5, "#7d8a91", 0.8),
  // middle bedroom
  thing("Bed", 29.3, 24.5, 7.3, 7, "#e9dcc0", 1.2, "bedE"),
  thing("Window Seat", 20.9, 35.2, 6.1, 1.5, "#7d8a91", 0.8),
  // SE bedroom
  thing("Desk", 38, 31, 3.2, 1.6, "#8a6a4a", 0.9),
  // loft: L sectional in the corner facing the TV on the west wall
  thing("Couch", 65.6, 23.6, 2.9, 6.6, "#7d7670", 1, "couchSide"),
  thing("Couch", 59.6, 30.2, 8.9, 2.4, "#7d7670", 1, "couchBack"),
  thing("TV", 49.3, 23.6, 1, 5, "#1f1f22", 1.6),
  thing("Coffee Table", 53, 30.3, 3.7, 1.7, "#6b4430", 0.7),
];

let cache: HTMLCanvasElement | null = null;
const M = 8; // feet of dark margin around the plan

function build() {
  const c = document.createElement("canvas");
  c.width = px(UP_WIDTH + M * 2);
  c.height = px(UP_DEPTH + M * 2);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(M), px(M));
  rect(ctx, -px(M), -px(M), c.width, c.height, "#141b2b"); // night outside
  upFloors.forEach((f, i) => floorTex(ctx, f, 40 + i));
  // rugs
  rug(ctx, 2.5, 5.5, 8, 7, "#3f5f7a", "#2b3f52", "#d8c9a3", "#d8c9a3"); // NW bedroom
  rug(ctx, 54, 23.5, 9, 6, "#9e2b2b", "#e9dcc0", "#2f5a3c", "#d9b25c"); // loft
  rug(ctx, 55.5, 4, 4, 7.5, "#e9dcc0", "#7a5a3c", "#c7b590", "#cdb98e"); // master
  // soft shading under walls
  for (const s of upSolids) {
    if (s.kind !== "wall") continue;
    const x = px(s.x), y = px(s.y), w = px(s.x + s.w) - x, h = px(s.y + s.h) - y;
    rect(ctx, x, y + h, w, 3, "rgba(60,35,20,0.14)");
  }
  return c;
}

export function drawUpstairsGround(ctx: Ctx) {
  if (!cache) cache = build();
  rect(ctx, -px(M) - 2000, -px(M) - 2000, cache.width + 4000, cache.height + 4000, "#141b2b");
  ctx.drawImage(cache, -px(M), -px(M));
}

/** Stairs going down to the east: treads darken as they drop. */
export function drawStairsDown(ctx: Ctx, s: Solid) {
  const X = px(s.x), Y = px(s.y), W = px(s.x + s.w) - X, H = px(s.y + s.h) - Y;
  rect(ctx, X - 1, Y - 1, W + 2, H + 2, OUT);
  const steps = 8, stepW = Math.floor(W / steps);
  for (let k = 0; k < steps; k++) {
    const v = Math.round(214 - k * 14);
    const x = X + k * stepW, w = k === steps - 1 ? W - k * stepW : stepW;
    rect(ctx, x, Y, w, H, `rgb(${v},${v - 2},${v - 6})`);
    rect(ctx, x, Y, 1, H, "#ffffff");
    rect(ctx, x + w - 1, Y, 1, H, `rgb(${v - 30},${v - 32},${v - 36})`);
  }
}
