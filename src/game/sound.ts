// Sound effects (from freesound.org).
//
// munch.m4a: "munching on a cucumber" by leafs67 (#379345), trimmed to 5.0s–5.8s.
// bark.m4a: "small dog barking" by vlatkoblazek (#261020), trimmed to 6.97s–7.37s (starts right on the bark).
// poop.m4a: "fart 3" by timtube (#61055).
// momfart.m4a: "bad chili fart" (freesound.org #94989), plays with Mom's green cloud in Pea Hunt.
// momfart-snack.m4a: "stacie fart", supplied by the user: Mom's fart in Snack Thief.
// motorcycle.m4a: "kawasaki zx6r start" by sclolex (freesound.org #211668), loops in the garage.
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
  for (const name of ["munch", "bark", "poop", "momfart", "momfart-snack", "motorcycle"]) load(name);
}

let music: HTMLAudioElement | null = null;
let muted = false;
// which song is playing: Pea Hunt / menus use "Christmas Treats", Snack Thief uses "Pixel Santa's Sneak" (both from the user)
const TRACKS = { main: "/sounds/music.m4a", snacks: "/sounds/snack-music.m4a" };
let track: keyof typeof TRACKS = "main";

/** Switch the background song (keeps playing if music had already started). */
export function setMusic(next: keyof typeof TRACKS) {
  if (next === track) return;
  track = next;
  if (!music) return; // unlockAudio will start the right one
  const wasPlaying = !music.paused;
  music.src = TRACKS[track];
  if (wasPlaying) void music.play().catch(() => {});
}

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
    music = new Audio(TRACKS[track]);
    music.loop = true;
    music.volume = 0.35;
    music.muted = muted;
  }
  if (music.paused) void music.play().catch(() => {});
}

function play(name: string, volume = 1, rate = 1): AudioBufferSourceNode | null {
  const buf = buffers[name];
  if (!ac || !buf || muted) return null;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate; // >1 plays faster (and a bit higher)
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(gain).connect(ac.destination);
  src.start();
  return src;
}

export const playMunch = () => play("munch");
export const playBark = () => play("bark", 0.75); // 25% quieter
let engine: AudioBufferSourceNode | null = null;
/** Bubba's bike: loop the engine while the dog is in the garage, stop when she leaves. */
export function setGarageEngine(on: boolean) {
  if (on && !engine && ac && buffers.motorcycle && !muted) {
    engine = ac.createBufferSource();
    engine.buffer = buffers.motorcycle;
    engine.loop = true;
    engine.connect(ac.destination);
    engine.start();
  } else if ((!on || muted) && engine) {
    try { engine.stop(); } catch { /* already stopped */ }
    engine = null;
  }
}

let momFart: AudioBufferSourceNode | null = null;
export const playMomFart = () => { momFart = play("momfart", 0.75); }; // 25% quieter
/** Mom's fart when she spots Phoebe in Snack Thief (its own sound). */
export const playMomFartSnack = () => { play("momfart-snack", 0.75, 1.5); }; // 50% faster
/** Cut her fart off (she went out of view). */
export const stopMomFart = () => {
  try { momFart?.stop(); } catch { /* already finished */ }
  momFart = null;
};
export const playPoop = () => play("poop");

/** "Ding-dong": a two-note doorbell chime, synthesized (no file). */
export function playDoorbell() {
  if (!ac || muted) return;
  const now = ac.currentTime;
  for (const [freq, at] of [[659.3, 0], [523.3, 0.45]] as const) {
    for (const [mult, vol] of [[1, 0.35], [2, 0.08], [3, 0.04]] as const) { // bell-ish overtones
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0, now + at);
      g.gain.linearRampToValueAtTime(vol, now + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + at + 1.4);
      o.connect(g).connect(ac.destination);
      o.start(now + at);
      o.stop(now + at + 1.5);
    }
  }
}
