// First floor layout, measured off the Floorplanner export. Units are feet;
// (0,0) is the top-left (back wall / living room) corner of the house.

export type Rect = { x: number; y: number; w: number; h: number };

export type Solid = Rect & {
  kind: "wall" | "door" | "furniture";
  color: string;
  /** How tall it is drawn in the oblique view, in feet. */
  height: number;
  label?: string;
};

export type Floor = Rect & { color: string; label?: string };

export const HOUSE_WIDTH = 48;
export const HOUSE_DEPTH = 35;
export const START = { x: 24, y: 13 };

const T = 0.5; // wall thickness
const WALL_H = 2.2;
const WALL = "#e9e4da";
const DOOR = "#a0522d";

const wall = (x: number, y: number, w: number, h: number): Solid => ({
  x, y, w, h, kind: "wall", color: WALL, height: WALL_H,
});

const furniture = (
  label: string, x: number, y: number, w: number, h: number, color: string, height = 0.8,
): Solid => ({ x, y, w, h, kind: "furniture", color, height, label });

export const floors: Floor[] = [
  { x: 0, y: 0, w: 48, h: 24.5, color: "#f3e2b8", label: "Great Room" },
  { x: 24, y: 16.5, w: 7.5, h: 8, color: "#ead6a6", label: "Entry" },
  { x: 31, y: 24, w: 17, h: 11, color: "#f3e2b8" },
  { x: 31, y: 26, w: 3.5, h: 9, color: "#dfe7ec", label: "Bath" },
  { x: 39, y: 26, w: 9, h: 9, color: "#e8d3a9", label: "Office" },
  { x: 36, y: 0, w: 12, h: 16.5, color: "#efe6d4", label: "Kitchen" },
];

export const solids: Solid[] = [
  // Outer walls
  wall(0, 0, 48, T),
  wall(0, 0, T, 24.5),
  wall(0, 24, 25, T),
  { x: 25, y: 24, w: 2.5, h: T, kind: "door", color: DOOR, height: WALL_H, label: "Front Door" },
  wall(27.5, 24, 3.5, T),
  wall(31, 34.5, 17, T),
  wall(47.5, 0, T, 35),

  // Entry: angled wall down into the hall / bath wall
  wall(27.5, 16.5, 2.5, T),
  wall(29.5, 17, 1, T),
  wall(30.5, 17.5, T, 1),
  wall(31, 18, T, 17),

  // Closets (closed off)
  furniture("Closets", 18, 16.5, 6, 8, "#d8cfbf", WALL_H),

  // Half bath
  wall(31, 26, 3.5, T),
  wall(34, 26, T, 3.5),
  wall(34, 33, T, 1.5),

  // Kitchen back wall, pantry, stairs, office
  wall(39, 16.5, 6, T),
  wall(45, 14, T, 2.5),
  wall(45, 14, 3, T),
  wall(39, 16.5, T, 11.5),
  wall(39, 33.8, T, 1),
  wall(39, 26, 9, T),
  furniture("Pantry", 45.5, 14.5, 2, 4, "#c8b89a", WALL_H),
  furniture("Stairs", 39.5, 18.5, 8, 7.5, "#f7f7f7", 1.2),

  // Living room
  furniture("TV / Fireplace", T, 7.8, 2.5, 6.5, "#8b5a3c", 1.4),
  furniture("Sideboard", 1, 2.5, 1.8, 3, "#9c6b3f"),
  furniture("Couch", 6.4, 4.7, 9.4, 3, "#7d7670"),
  furniture("Couch", 12.8, 7.7, 3, 6.6, "#7d7670"),
  furniture("Chair", 6, 16.5, 2.6, 2.6, "#fbfbf8"),
  furniture("Chair", 11, 16.5, 2.6, 2.6, "#fbfbf8"),
  furniture("Plant", 1, 20, 2, 2, "#3f7d3a", 2.4),

  // Dining
  furniture("Dining Table", 20, 5.5, 10, 3.8, "#4a2c22", 0.9),

  // Kitchen
  furniture("Sink Counter", 37, T, 9, 2, "#a0402a", 1),
  furniture("Counter", 45.8, T, 1.7, 13.5, "#7a3e22", 1.6),
  furniture("Island", 38.5, 4.7, 3.5, 5, "#f0f0f0", 1),
  furniture("Fridge / Oven", 39.5, 17, 5.5, 1.4, "#9a9a9a", 1.8),

  // Office
  furniture("Bookshelf", 41, 26.5, 5, 1.2, "#b8844f", 1.8),
  furniture("Desk", 41.5, 29.5, 4, 2, "#5c4330", 0.9),
];

/** Glass in the back wall, drawn on top of it. */
export const windows: { x: number; w: number }[] = [
  { x: 2.5, w: 5 }, { x: 9, w: 5 }, { x: 17, w: 5 }, { x: 26.7, w: 8 },
];
