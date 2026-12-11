// Sound effects (from freesound.org).
//
// munch.m4a: "munching on a cucumber" by leafs67 (#379345), trimmed to 5.0s–5.8s.
// bark.m4a: "small dog barking" by vlatkoblazek (#261020), trimmed to 6.97s–7.37s (starts right on the bark).
// poop.m4a: "fart 3" by timtube (#61055).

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
  for (const name of ["munch", "bark", "poop"]) load(name);
}

/** Browsers only allow audio after a user gesture; call this from a key/click handler. */
export function unlockAudio() {
  initAudio();
  if (ac!.state === "suspended") void ac!.resume();
}

function play(name: string) {
  const buf = buffers[name];
  if (!ac || !buf) return;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(ac.destination);
  src.start();
}

export const playMunch = () => play("munch");
export const playBark = () => play("bark");
export const playPoop = () => play("poop");
