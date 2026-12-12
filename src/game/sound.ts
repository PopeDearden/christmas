// Sound effects (from freesound.org).
//
// munch.m4a: "munching on a cucumber" by leafs67 (#379345), trimmed to 5.0s–5.8s.
// bark.m4a: "small dog barking" by vlatkoblazek (#261020), trimmed to 6.97s–7.37s (starts right on the bark).
// poop.m4a: "fart 3" by timtube (#61055).
// momfart.m4a: "bad chili fart" (freesound.org #94989), plays with Mom's green cloud.
// music.m4a: "Christmas Treats", supplied by the user; loops for the whole game.

let ac: AudioContext | null = null;
const buffers: Record<string, AudioBuffer> = {};

function load(name: string) {
  void fetch(`/sounds/${name}.m4a`)
    .then((r) => r.arrayBuffer())
    .then((b) => ac!.decodeAudioData(b))
    .then((buf) => { buffers[name] = buf; })
    .catch(() => {});
}

/** Create the audio context and download/decode every sound up front, so the first one is ready. */
export function initAudio() {
  if (ac) return;
  ac = new AudioContext(); // starts suspended until a user gesture
  for (const name of ["munch", "bark", "poop", "momfart"]) load(name);
}

let music: HTMLAudioElement | null = null;
let muted = false;

/** Mute or unmute everything (music + sound effects). Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  if (music) music.muted = muted;
  return muted;
}

/** Browsers only allow audio after a user gesture; call this from a key/click handler. */
export function unlockAudio() {
  initAudio();
  if (ac!.state === "suspended") void ac!.resume();
  // background song, on repeat, a little quieter than the sound effects
  if (!music) {
    music = new Audio("/sounds/music.m4a");
    music.loop = true;
    music.volume = 0.35;
    music.muted = muted;
  }
  if (music.paused) void music.play().catch(() => {});
}

function play(name: string) {
  const buf = buffers[name];
  if (!ac || !buf || muted) return;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(ac.destination);
  src.start();
}

export const playMunch = () => play("munch");
export const playBark = () => play("bark");
export const playMomFart = () => play("momfart");
export const playPoop = () => play("poop");
