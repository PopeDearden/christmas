// Pea pods the doodle eats, and the poops that follow. Positions in feet.

export const PEAS_PER_POOP = 6;
export const POOP_COUNTDOWN_MS = 3000;
export const SQUAT_MS = 1200;
export const EAT_RADIUS = 1.1; // feet from the dog's feet to a pea

export type PeaLevel = "main" | "upstairs" | "basement" | "yard";

/**
 * Twelve in all: three per floor and three in the backyard, spread out so you
 * have to explore everywhere. z is how high it sits (feet); above 0 = jump up to it.
 */
export const PEA_SPOTS: { level: PeaLevel; x: number; y: number; z?: number }[] = [
  // main floor: behind the couch, on the office desk, out in the garage behind the Kia
  { level: "main", x: 8.5, y: 3.6 },
  { level: "main", x: 43, y: 30.8, z: 0.9 },
  { level: "main", x: 4.5, y: 41.5 },
  // upstairs: on the NW bedroom's bed, deep in the walk-in closet, in the laundry room
  { level: "upstairs", x: 3.7, y: 8.9, z: 1.2 },
  { level: "upstairs", x: 45, y: 3.6 },
  { level: "upstairs", x: 44, y: 34.5 },
  // basement: on the bedroom bed, by the piano, between the boxes in the storage room
  { level: "basement", x: 4.5, y: 9.4, z: 1.2 },
  { level: "basement", x: 67, y: 15.6 },
  { level: "basement", x: 69.5, y: 42.6 },
  // backyard: out by the Sasquatch, on a garden bed, beside the shed
  { level: "yard", x: 66, y: 21 },
  { level: "yard", x: 16.2, y: 38.4, z: 0.8 },
  { level: "yard", x: 100.5, y: 36.5 },
];
