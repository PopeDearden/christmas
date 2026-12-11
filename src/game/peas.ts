// Pea pods the doodle eats, and the poops that follow. Positions in feet.

export const PEAS_PER_POOP = 6;
export const POOP_COUNTDOWN_MS = 3000;
export const SQUAT_MS = 1200;
export const EAT_RADIUS = 1.1; // feet from the dog's feet to a pea

export type PeaLevel = "main" | "upstairs" | "basement";

/**
 * Six per floor, tucked into far corners so you have to explore everywhere.
 * z is how high it sits (feet); above 0 means jump up to it.
 */
export const PEA_SPOTS: { level: PeaLevel; x: number; y: number; z?: number }[] = [
  // main floor
  { level: "main", x: 8.5, y: 3.6 }, // behind the couch
  { level: "main", x: 4.5, y: 19 }, // living-room corner by the plant
  { level: "main", x: 44, y: 3.6 }, // kitchen corner by the sink
  { level: "main", x: 26.2, y: 22.6 }, // entry nook by the garage door
  { level: "main", x: 32.7, y: 30.5 }, // half bath
  { level: "main", x: 43, y: 30.8, z: 0.9 }, // on top of the office desk: jump up to get it
  // upstairs
  { level: "upstairs", x: 5, y: 4.5, z: 1.2 }, // on the bed: jump up
  { level: "upstairs", x: 1.5, y: 14.5 }, // south-west corner
  { level: "upstairs", x: 22.5, y: 2 }, // north-east corner
  { level: "upstairs", x: 15, y: 2.6 }, // beside the dresser
  { level: "upstairs", x: 9, y: 14.6 }, // along the south wall
  { level: "upstairs", x: 21, y: 14.8 }, // tucked below the stairwell
  // basement
  { level: "basement", x: 2.5, y: 16.5 }, // south-west corner
  { level: "basement", x: 6.5, y: 9.2, z: 1 }, // on the couch: jump up
  { level: "basement", x: 18, y: 11.2, z: 1.2 }, // on the ping pong table: jump up
  { level: "basement", x: 26.5, y: 7 }, // east wall
  { level: "basement", x: 12, y: 1.5 }, // north wall
  { level: "basement", x: 21, y: 16.5 }, // by the furnace
];
