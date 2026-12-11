// Pea pods the doodle eats, and the poops that follow. Positions in feet.

export const PEAS_PER_POOP = 5;
export const POOP_COUNTDOWN_MS = 5000;
export const SQUAT_MS = 1200;
export const EAT_RADIUS = 1.1; // feet from the dog's feet to a pea

/** One per room-ish. z is how high it sits (feet); above 0 means jump up to it. */
export const PEA_SPOTS: { x: number; y: number; z?: number }[] = [
  { x: 9.5, y: 11.5 }, // living room rug
  { x: 4.5, y: 18 }, // by the plant and swivel chairs
  { x: 25, y: 12.5 }, // under the dining table's south side
  { x: 43.8, y: 11 }, // kitchen, between island and counter
  { x: 36.5, y: 22 }, // hallway
  { x: 43, y: 30.8, z: 0.9 }, // on top of the office desk: jump up to get it
  { x: 32.7, y: 30.5 }, // half bath
];
