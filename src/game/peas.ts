// Pea pods the doodle eats, and the poops that follow. Positions in feet.

export const PEAS_PER_POOP = 6;
export const POOP_COUNTDOWN_MS = 3000;
export const SQUAT_MS = 1200;
export const EAT_RADIUS = 1.1; // feet from the dog's feet to a pea

export type PeaLevel = "main" | "upstairs" | "basement" | "yard";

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
  { level: "upstairs", x: 3.7, y: 8.9, z: 1.2 }, // on the NW bedroom's bed: jump up
  { level: "upstairs", x: 45, y: 3.6 }, // deep in the walk-in closet
  { level: "upstairs", x: 37, y: 10 }, // master bath, between the tub and vanity
  { level: "upstairs", x: 56, y: 13.5 }, // master bedroom, by the bath door
  { level: "upstairs", x: 4, y: 19 }, // laundry room
  { level: "upstairs", x: 44, y: 34.5 }, // SE bedroom, by the window
  // basement
  { level: "basement", x: 4.5, y: 9.4, z: 1.2 }, // on the bedroom bed: jump up
  { level: "basement", x: 4, y: 21.5 }, // in the purple closet
  { level: "basement", x: 14.8, y: 19 }, // bathroom, by the toilet
  { level: "basement", x: 38, y: 3.4 }, // by the kitchen pantry
  { level: "basement", x: 50.5, y: 37.5 }, // gym, past the treadmill
  { level: "basement", x: 69.5, y: 42.6 }, // between the boxes in the storage room
  // backyard
  { level: "yard", x: 100.5, y: 36.5 }, // beside the shed in the far corner
  { level: "yard", x: 16.2, y: 38.4, z: 0.8 }, // on a garden bed: jump up
  { level: "yard", x: 41.5, y: 47.5 }, // on the putting green
  { level: "yard", x: 72.3, y: 3.2 }, // behind a Christmas tree by the back fence
  { level: "yard", x: 7, y: 47 }, // west side, past the garden beds
  { level: "yard", x: 67, y: 47.5 }, // on the deck
];
