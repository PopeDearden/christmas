// Second floor, measured off the user's Floorplanner export (about 69 × 37 ft).
// Its own coordinate space: (0,0) is the top-left corner of the upstairs plan.
//
//   NW bedroom | full bath | toilet + walk-in closet / master bath | master bedroom
//   ---------------------------- hallway --------------------------------- stairs
//   laundry | SW bedroom | closets | middle bedroom | SE bedroom | loft (sectional + TV)
import type { Floor, Solid } from "./houseMap";
import { OUT, px, rect, type Ctx } from "./art/draw";
import { floorTex, pine, rug, snowField } from "./art/tiles";
import { drawSnow } from "./art/decor";

export const UP_WIDTH = 69;
export const UP_DEPTH = 37.3;

const T = 0.5;
const WALL_H = 2.5;
const wall = (x: number, y: number, w: number, h: number): Solid => ({
  x, y, w, h, kind: "wall", color: "#e9e4da", height: WALL_H, exterior: false, finish: "textured",
});
/** Outer south walls: cut low so the rooms stay visible, with siding outside. */
const low = (x: number, y: number, w: number, h: number): Solid => ({
  ...wall(x, y, w, h), height: 1.2, exterior: true,
});
const thing = (
  label: string, x: number, y: number, w: number, h: number, color: string, height: number, art?: string,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label, art, finish: "textured" });

/** Stairs down: in the east, below the master bedroom, open to the hall on the west. */
export const STAIRWELL = { x: 60.4, y: 16.5, w: 8.1, h: 6.3 };
/** Stepping this far onto the stairs takes you down. */
export const STAIRS_BACK_DOWN = { x: 63, y: 16.5, w: 5.5, h: 6.3 };
/** Where you arrive coming up: on the hall landing just west of the stairs. */
export const ARRIVE_UPSTAIRS = { x: 58.5, y: 19.4 };

export const upFloors: Floor[] = [
  // carpeted bedrooms + walk-in closets
  { x: 0, y: 2.9, w: 18.5, h: 13.1, color: "#9a9a9e", tex: "carpet", label: "Bedroom" },
  { x: 33.4, y: 0, w: 17, h: 6.2, color: "#9a9a9e", tex: "carpet", label: "Closet" },
  { x: 50.4, y: 0, w: 18.6, h: 16, color: "#9a9a9e", tex: "carpet", label: "Master" },
  { x: 0, y: 16, w: 10.6, h: 8.1, color: "#9a9a9e", tex: "carpet", label: "Closet" },
  { x: 0, y: 24.1, w: 15.5, h: 9, color: "#9a9a9e", tex: "carpet", label: "Bedroom" },
  { x: 9, y: 33, w: 6.6, h: 4.2, color: "#9a9a9e", tex: "carpet" },
  { x: 20.1, y: 20.5, w: 16.8, h: 12.7, color: "#9a9a9e", tex: "carpet", label: "Bedroom" },
  { x: 20.1, y: 33, w: 7.2, h: 4.2, color: "#9a9a9e", tex: "carpet" },
  // tiled baths + laundry
  { x: 18.5, y: 2.9, w: 9.1, h: 13.1, color: "#dfe7ec", tex: "smalltile", label: "Bath" },
  { x: 27.6, y: 0, w: 5.8, h: 6.2, color: "#dfe7ec", tex: "smalltile" },
  { x: 27.6, y: 6.2, w: 22.8, h: 9.8, color: "#dfe7ec", tex: "smalltile", label: "Master Bath" },
  { x: 36.9, y: 20.5, w: 12.1, h: 16.7, color: "#ece6d8", tex: "tile", label: "Laundry" },
  // carpeted hallway, landing and loft
  { x: 10.6, y: 16, w: 58.4, h: 4.7, color: "#9a9a9e", tex: "carpet" },
  { x: 40.9, y: 12.9, w: 9.5, h: 3.2, color: "#9a9a9e", tex: "carpet" },
  { x: 10.6, y: 20.5, w: 9.5, h: 3.6, color: "#9a9a9e", tex: "carpet" },
  { x: 48.8, y: 20.5, w: 20.2, h: 12.7, color: "#9a9a9e", tex: "carpet", label: "Loft" },
];

export const upSolids: Solid[] = [
  // ---- outer walls (top wall nudged off y=0 so it skips the first floor's window art)
  { ...wall(0, 2.9, 27.6, T), height: 4, windows: [{ x: 3.4, w: 8 }] }, // tall back walls
  { ...wall(27.6, 0.001, 41.4, T), height: 4, windows: [{ x: 53.6, w: 4.7 }, { x: 61.2, w: 5.9 }] },
  wall(0, 2.9, T, 30.3),
  wall(68.5, 0, T, 33.2),
  // south side steps in and out around the window bays
  low(0, 32.7, 9, T),
  wall(9, 32.7, T, 4.5),
  { ...low(9, 36.7, 18.3, T), windows: [{ x: 9.4, w: 5.8 }, { x: 20.7, w: 5.7 }] },
  wall(27.3, 32.7, T, 4.5),
  low(27.3, 32.7, 9.6, T),
  wall(36.9, 32.7, T, 4.5),
  { ...low(36.9, 36.7, 12.1, T), windows: [{ x: 40.5, w: 6 }] },
  wall(48.8, 32.7, T, 4.5),
  low(48.8, 32.7, 20.2, T),

  // ---- north rooms
  // NW bedroom: door to its walk-in closet (2.7–5.1) and to the hall (13.7–16)
  wall(0, 16, 2.7, T),
  wall(5.1, 16, 8.6, T),
  wall(16, 16, 2.5, T),
  wall(18.5, 2.9, T, 13.6),
  // full bath: partition between tub/toilet and the vanity, door to the hall
  wall(18.5, 8.9, 5.2, T),
  wall(26.6, 8.9, 1, T),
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

  // ---- west closets: the NW bedroom's walk-in (door on its north side) and a
  // narrow linen closet with its door on the hall
  wall(7.6, 16, T, 8.1),
  wall(10.6, 16, T, 1.9),
  wall(10.6, 20.4, T, 3.7),

  // ---- SW bedroom: door from the hall nook
  wall(0, 24.1, 11.8, T),
  wall(14.5, 24.1, 1, T),
  wall(15.5, 24.1, T, 13.1),
  // two stacked closets between the SW and middle bedrooms:
  // the upper opens west into the SW bedroom, the lower east into the middle bedroom
  thing("Closet", 16, 24.6, 4.1, 5.4, "#d8cfbf", WALL_H, "closetW"),
  wall(15.5, 30, 4.6, T),
  thing("Closet", 16, 30.5, 4.1, 6.2, "#d8cfbf", WALL_H, "closetE"),

  // ---- middle bedroom: door on its west wall from the hall nook
  wall(20.1, 20.5, T, 0.3),
  wall(20.1, 23.3, T, 6.7),
  wall(20.1, 20.5, 16.8, T),
  // hall closet with sliding doors, along the bedroom's north wall
  thing("Hall Closet", 25.8, 20.5, 11.1, 2.7, "#d8cfbf", WALL_H, "closetN"),

  // ---- laundry room (with its own closet), door to the hall
  wall(36.9, 20.5, T, 12.2),
  wall(36.9, 20.5, 7.3, T),
  wall(47.1, 20.5, 1.9, T),
  wall(48.8, 20.5, T, 12.2),
  thing("Laundry Closet", 37.4, 21, 4.4, 9, "#d8cfbf", WALL_H, "closetE"),
  thing("Washer", 37.6, 31.4, 2.4, 2.3, "#eef0f2", 1.3, "washer"),
  thing("Dryer", 37.6, 34, 2.4, 2.3, "#eef0f2", 1.3, "washer"),

  // ---- furniture
  // NW bedroom: bed, nightstand, L-shaped corner desk
  thing("Bed", 0.6, 6.8, 5.7, 4.4, "#5a6b8c", 1.2, "bedW"),
  thing("Nightstand", 0.6, 4.6, 1.6, 1.6, "#2c2420", 1),
  thing("Corner Desk", 13.8, 3.4, 4.2, 1.6, "#2c2420", 0.9),
  thing("Corner Desk", 16.4, 5, 1.6, 2.6, "#2c2420", 0.9),
  // walk-in closet shelves
  thing("Clothes", 0.6, 22.4, 6.6, 1.4, "#c9a77a", 1.6, "clothesRack"),
  thing("Clothes", 0.6, 16.7, 1.4, 5.2, "#c9a77a", 1.6, "clothesRack"),
  // full bath
  thing("Tub", 19, 3.4, 8.1, 2, "#f4f4f4", 1, "tubAlcove"),
  thing("Toilet", 19, 6.4, 2.2, 1.8, "#ffffff", 1, "toiletW"),
  thing("Vanity", 19, 9.8, 2.6, 5.8, "#f4f4f4", 1.1, "vanity2"),
  // toilet room + walk-in closet
  thing("Toilet", 29.6, 0.6, 1.8, 2.2, "#ffffff", 1, "toiletN"),
  thing("Dresser", 34, 0.5, 7.5, 1.4, "#6b4a33", 1.4),
  thing("Clothes", 41.9, 0.5, 8, 1.4, "#c9a77a", 1.6, "clothesRack"),
  // master bath
  thing("Double Vanity", 41.8, 6.7, 8.2, 2, "#f4f4f4", 1.1, "vanity2"),
  thing("Shower", 28.1, 11.2, 5.2, 4.4, "#cfe3ee", 2.2, "shower"),
  thing("Tub", 34, 12.4, 6, 3.1, "#f8f8f8", 0.9, "tubOval"),
  // master bedroom: bed, nightstands, armoire with a standing mirror beside it
  thing("Bed", 60.2, 4.6, 7.8, 6.4, "#7a4a6b", 1.2, "bedE"),
  thing("Nightstand", 66.6, 2.6, 1.4, 1.4, "#1f1a18", 1),
  thing("Nightstand", 66.6, 11.6, 1.4, 1.4, "#1f1a18", 1),
  thing("Armoire", 50.9, 2.8, 2.3, 4.8, "#7a6a5c", 2.6),
  thing("Standing Mirror", 54.2, 1.3, 2.2, 0.8, "#c9d6de", 2.2, "mirror"),
  // SW bedroom
  thing("Bed", 0.6, 26.4, 6, 4.4, "#c0392b", 1.2, "bedW"),
  thing("Window Seat", 9.5, 35.1, 5.6, 1.5, "#7d8a91", 0.8),
  // middle bedroom
  thing("Bed", 29.3, 24.5, 7.3, 7, "#e9dcc0", 1.2, "bedE"),
  thing("Window Seat", 20.7, 35.1, 6.2, 1.5, "#7d8a91", 0.8),
  // loft: grey L sectional in the corner facing the TV on the west wall
  thing("Couch", 65.6, 23.6, 2.9, 6.6, "#7d7670", 1, "couchSideGrey"),
  thing("Couch", 59.6, 30.2, 8.9, 2.4, "#7d7670", 1, "couchBackGrey"),
  thing("TV", 49.3, 23.6, 1, 5, "#1f1f22", 1.6),
  thing("Coffee Table", 53, 30.3, 3.7, 1.7, "#6b4430", 0.7),
];

let cache: HTMLCanvasElement | null = null;
const M = 8; // feet of snowy yard around the plan

function build() {
  const c = document.createElement("canvas");
  c.width = px(UP_WIDTH + M * 2);
  c.height = px(UP_DEPTH + M * 2);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(M), px(M));
  snowField(ctx, -px(M), -px(M), c.width, c.height, 61); // same snowy yard as downstairs
  // soft blue shadow the house casts on the snow
  rect(ctx, px(UP_WIDTH), 0, px(1.2), px(UP_DEPTH), "rgba(110,135,175,0.25)");
  for (const [x, y, sz] of [[-4, 6, 8], [-5, 26, 9], [72, 4, 8], [73, 24, 9], [14, 42, 7], [44, 42, 8], [62, 40, 7]]) {
    pine(ctx, px(x), px(y), sz);
  }
  upFloors.forEach((f, i) => floorTex(ctx, f, 40 + i));
  // rugs
  rug(ctx, 2.5, 5.5, 8, 7, "#3f5f7a", "#2b3f52", "#d8c9a3", "#d8c9a3"); // NW bedroom
  rug(ctx, 54, 23.5, 9, 6, "#9e2b2b", "#e9dcc0", "#2f5a3c", "#d9b25c"); // loft
  rug(ctx, 57.4, 2.3, 10.6, 8.6, "#e9dcc0", "#7a5a3c", "#c7b590", "#cdb98e"); // master, centered under the bed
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
  rect(ctx, -px(M) - 2000, -px(M) - 2000, cache.width + 4000, cache.height + 4000, "#dde7f1");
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

/** Inside the second floor's footprint (art pixels), including the walls and their height above. */
const insideUpstairs = (x: number, y: number) => upFloors.some((f) =>
  x > px(f.x - 0.6) && x < px(f.x + f.w + 0.6) && y > px(f.y - 2.8) && y < px(f.y + f.h + 0.6));

export function drawUpstairsOverlay(ctx: Ctx, t: number) {
  drawSnow(ctx, t, UP_WIDTH, UP_DEPTH, insideUpstairs);
}
