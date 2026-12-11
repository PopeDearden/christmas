// Sound effects.
//
// munch.m4a: "munching on a cucumber" by leafs67 (freesound.org #379345),
// trimmed to start at 5s.

let ac: AudioContext | null = null;
let munch: AudioBuffer | null = null;

/** Browsers only allow audio after a user gesture; call this from a key/click handler. */
export function unlockAudio() {
  if (!ac) {
    ac = new AudioContext();
    void fetch("/sounds/munch.m4a")
      .then((r) => r.arrayBuffer())
      .then((b) => ac!.decodeAudioData(b))
      .then((buf) => { munch = buf; })
      .catch(() => {});
  }
  if (ac.state === "suspended") void ac.resume();
}

export function playMunch() {
  if (!ac || !munch) return;
  const src = ac.createBufferSource();
  src.buffer = munch;
  src.connect(ac.destination);
  src.start();
}
