// First floor layout, measured off the Floorplanner export. Units are feet;
// (0,0) is the top-left (back wall / living room) corner of the house.

export type Rect = { x: number; y: number; w: number; h: number };

export type Solid = Rect & {
  kind: "wall" | "door" | "furniture";
  color: string;
  /** How tall it is drawn in the oblique view, in feet. */
  height: number;
  label?: string;
  /** Sprite drawer id (see art/house.ts); falls back to a plain box. */
  art?: string;
  /** Diagonal walls: center line in feet. The rect is just its bounding box. */
  line?: { x1: number; y1: number; x2: number; y2: number };
  /** false = drawn only; collision comes from separate hidden pieces. */
  collide?: boolean;
  /** Lies on the floor (like stairs): drawn with the ground, never over the player. */
  flat?: boolean;
  /** Override whether a wall shows outside siding (true) or indoor wallpaper (false). */
  exterior?: boolean;
  /** Indoor wall finish: striped wallpaper (default) or plain textured white. */
  finish?: "wallpaper" | "textured";
  /** Windows set into this (horizontal) wall, x and width in feet. */
  windows?: { x: number; w: number }[];
};

export type Floor = Rect & {
  color: string;
  label?: string;
  /** Floor texture used by the ground layer. */
  tex: "wood" | "darkwood" | "tile" | "smalltile" | "slate" | "concrete" | "carpet";
};

export const HOUSE_WIDTH = 48;
export const HOUSE_DEPTH = 44.5;
export const START = { x: 37, y: 30.8 }; // in the hall, in front of the office's French doors

/** Where the stairs lead (feet). Stepping far enough onto a flight triggers it. */
export const STAIRS_UP = { x: 42, y: 22.5, w: 5.5, h: 3.4 };
export const STAIRS_DOWN = { x: 42, y: 18.6, w: 5.5, h: 3.4 };
/** Where you arrive back downstairs, in the hall facing the stairs' foot. */
export const FROM_UPSTAIRS = { x: 37.6, y: 24.2 };
export const FROM_BASEMENT = { x: 37.6, y: 20.3 };
/** Walking into the sliding patio doors in the back wall goes out to the yard. */
export const PATIO_DOORS = { x: 27.2, y: 0.5, w: 7, h: 0.55 };
export const FROM_YARD = { x: 30.7, y: 1.8 };

const T = 0.5; // wall thickness
const WALL_H = 2.5;
const WALL = "#e9e4da";
const DOOR = "#a0522d";

const wall = (x: number, y: number, w: number, h: number): Solid => ({
  x, y, w, h, kind: "wall", color: WALL, height: WALL_H,
});

/** Front-of-house walls are cut away low (dollhouse style) so rooms stay visible. */
const lowWall = (x: number, y: number, w: number, h: number): Solid => ({
  ...wall(x, y, w, h), height: 1.2,
});

const furniture = (
  label: string, x: number, y: number, w: number, h: number, color: string, height = 0.8,
  art?: string,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label, art });

/**
 * A wall (or door) along a diagonal center line. One drawn piece plus a row of
 * small hidden squares along the line for collision.
 */
const diagWall = (
  x1: number, y1: number, x2: number, y2: number, art = "diagWall", label?: string,
): Solid[] => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.ceil(len / 0.2);
  const pieces: Solid[] = [];
  for (let i = 0; i <= n; i++) {
    const cx = x1 + ((x2 - x1) * i) / n, cy = y1 + ((y2 - y1) * i) / n;
    pieces.push({ x: cx - T / 2, y: cy - T / 2, w: T, h: T, kind: "wall", color: WALL, height: 0, art: "hidden" });
  }
  pieces.push({
    x: Math.min(x1, x2) - T / 2, y: Math.min(y1, y2) - T / 2,
    w: Math.abs(x2 - x1) + T, h: Math.abs(y2 - y1) + T,
    kind: art === "diagWall" ? "wall" : "door", color: WALL, height: WALL_H,
    art, label, line: { x1, y1, x2, y2 }, collide: false,
  });
  return pieces;
};

const CHAIR = "#efe4cf";
const diningChair = (x: number, y: number, art: string) =>
  furniture("Dining Chair", x, y, 1.4, 1.2, CHAIR, 1.1, art);

export const floors: Floor[] = [
  { x: 0, y: 0, w: 48, h: 24.5, color: "#f3e2b8", label: "Great Room", tex: "wood" },
  { x: 24, y: 16.5, w: 7.5, h: 8, color: "#ead6a6", label: "Entry", tex: "slate" },
  { x: 31, y: 24, w: 17, h: 11, color: "#f3e2b8", tex: "wood" },
  { x: 31, y: 26, w: 3.5, h: 9, color: "#dfe7ec", label: "Bath", tex: "smalltile" },
  { x: 39, y: 26, w: 9, h: 9, color: "#e8d3a9", label: "Office", tex: "darkwood" },
  { x: 0, y: 24.5, w: 31, h: 20, color: "#a9aaa6", label: "Garage", tex: "concrete" },
];

export const solids: Solid[] = [
  // Outer walls
  { ...wall(0, 0, 48, T), height: 4 }, // tall back wall: room for proper windows
  wall(0, 0, T, 44.5),
  lowWall(0, 24, 25, T),
  // Garage: below the great room, sharing its east wall with the half bath
  wall(31, 35, T, 9.5),
  lowWall(0, 44, 31.5, T),
  // Entry nook door out to the garage
  // garage door propped open so the dog can wander into the garage
  { x: 25, y: 24, w: 0.4, h: T, kind: "door", color: "#ecebe6", height: WALL_H, label: "Garage Door", art: "garageDoor" },
  wall(27.5, 24, 3.5, T),
  // Front door at the south end of the hall, between the half bath and office
  lowWall(31, 34.5, 4.25, T),
  { x: 35.25, y: 34.5, w: 3, h: T, kind: "door", color: DOOR, height: 2.2, label: "Front Door", art: "frontDoor" },
  lowWall(38.25, 34.5, 9.75, T),
  wall(47.5, 0, T, 35),

  // Entry: angled wall down into the hall / bath wall
  wall(27.5, 16.5, 2.25, T),
  ...diagWall(29.75, 16.75, 31.25, 18.25),
  wall(31, 18.25, T, 16.75),

  // Closets (closed off)
  furniture("Closets", 18, 16.5, 6, 8, "#d8cfbf", WALL_H, "closets"),

  // Half bath
  wall(31, 26, 3.5, T),
  wall(34, 26, T, 3.5),
  wall(34, 33, T, 1.5),
  furniture("Vanity", 31.5, 26.5, 2.5, 1.5, "#f4f4f4", 1.1, "vanity"),
  furniture("Toilet", 31.9, 32.3, 1.5, 1.9, "#ffffff", 1, "toilet"),

  // Kitchen back wall, pantry, stairs, office
  // Fridge/oven nook faces north into the kitchen: stub walls either side and
  // a full wall behind it separating the kitchen from the stairs.
  wall(39, 15.6, T, 2.4),
  // Pantry in the corner: diagonal door facing the kitchen, shelves inside
  ...diagWall(45.25, 16.25, 46.25, 14.25, "pantryDoor", "Pantry Door"),
  wall(45, 16.25, T, 1.75),
  wall(46.25, 14, 1.5, T),
  wall(39, 18, 9, T),
  // Stairs are open to the hall on the west; the hall wall resumes at the office.
  // corner stub kept low so it doesn't cover the entrance to the stairs up
  { ...wall(39, 26, T, 2), height: 0.6 },
  wall(39, 33.8, T, 1),
  // office's north wall kept low so it doesn't hide the down flight behind it
  { ...wall(39, 26, 9, T), height: 0.6 },
  // the white Kia Sorento parked nose-in in the garage
  furniture("Kia Sorento", 7.6, 26.6, 5.1, 12.5, "#f4f4f2", 1.4, "car"),
  furniture("Pantry Shelves", 46.6, 14.5, 0.9, 3.5, "#c8b89a", 1.6),
  // Stairs: the north flight goes down to the basement, the south flight up to
  // the second floor. Both open onto the hall; a rail divides them.
  { ...furniture("Stairs", 39, 18.5, 8.5, 7.5, "#f7f7f7", 0, "stairs"), collide: false, flat: true },
  { x: 39.3, y: 22.05, w: 8.2, h: 0.4, kind: "wall", color: WALL, height: 0, art: "hidden" },
  // Office French doors, swung open against the hall wall
  { x: 39.5, y: 28, w: 2.4, h: 0.25, kind: "door", color: DOOR, height: 2.1, label: "French Door", art: "glassDoor" },
  { x: 39.5, y: 33.55, w: 2.4, h: 0.25, kind: "door", color: DOOR, height: 2.1, label: "French Door", art: "glassDoor" },

  // Living room
  furniture("TV / Fireplace", T, 7.8, 2.5, 6.5, "#8b5a3c", 1.4, "fireplace"),
  furniture("Sideboard", 1, 2.5, 1.8, 3, "#9c6b3f", 1, "sideboard"),
  furniture("Couch", 6.4, 4.7, 9.4, 3, "#8f5f39", 1, "couchBack"),
  furniture("Couch", 12.8, 7.7, 3, 6.6, "#8f5f39", 1, "couchSide"),
  furniture("Chair", 6, 16.5, 2.6, 2.6, "#fbfbf8", 1, "swivel"),
  furniture("Chair", 11, 16.5, 2.6, 2.6, "#fbfbf8", 1, "swivel"),
  furniture("Plant", 1, 20, 2, 2, "#3f7d3a", 2.4, "plant"),
  furniture("Christmas Tree", 3.4, 1.2, 2.6, 2.4, "#2f6b3a", 6, "tree"),

  // Dining: table for 10 (4 chairs per side + one at each end)
  furniture("Dining Table", 20, 5.5, 10, 3.8, "#4a2c22", 0.9, "table"),
  diningChair(20.6, 4.1, "chairN"), diningChair(23.1, 4.1, "chairN"),
  diningChair(25.5, 4.1, "chairN"), diningChair(28, 4.1, "chairN"),
  diningChair(20.6, 9.4, "chairS"), diningChair(23.1, 9.4, "chairS"),
  diningChair(25.5, 9.4, "chairS"), diningChair(28, 9.4, "chairS"),
  furniture("Dining Chair", 18.7, 6.7, 1.2, 1.4, CHAIR, 1.1, "chairW"),
  furniture("Dining Chair", 30.1, 6.7, 1.2, 1.4, CHAIR, 1.1, "chairE"),

  // Kitchen
  // Back wall: orange-red sink run with black counter, wrapping into the corner
  furniture("Sink Counter", 36.5, T, 11, 2, "#a0402a", 1, "sinkCounter"),
  // Right wall: dark-wood base cabinets with white top, warm-wood uppers above
  furniture("Counter", 45.5, 2.5, 2, 11.5, "#4a2e1d", 3.2, "longCounter"),
  furniture("Island", 37.75, 4.7, 5, 5, "#f0f0f0", 1, "island"),
  // Built into the kitchen/stairs wall, facing north into the kitchen:
  // fridge, then the tall oven cabinet in the corner by the pantry
  furniture("Fridge", 39.5, 16, 2.9, 2, "#cfd4d8", 3, "fridge"),
  furniture("Wall Oven", 42.4, 16, 2.6, 2, "#4a2e1d", 3, "ovenTower"),

  // Office
  furniture("Bookshelf", 41.5, 26.5, 4.5, 1.2, "#c98f55", 1.4, "bookshelf"), // short, so it doesn't cover the stairs
  furniture("Desk", 41.8, 28.6, 2.4, 4.4, "#5c4330", 0.9, "desk"),
  furniture("Office Chair", 44.7, 30.1, 1.3, 1.3, "#222222", 1.1, "officeChair"),
];

/** Glass in the back wall, drawn on top of it. */
export const windows: { x: number; w: number }[] = [
  { x: 2.5, w: 5 }, { x: 9, w: 5 }, { x: 17, w: 5 }, { x: 26.7, w: 8 }, { x: 39.5, w: 4 },
];
