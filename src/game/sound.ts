// Little synthesized sound effects (Web Audio, no files).

let ac: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** Browsers only allow audio after a user gesture; call this from a key/click handler. */
export function unlockAudio() {
  if (!ac) {
    ac = new AudioContext();
    noise = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") void ac.resume();
}

/** One crunch: a short, sharp burst of band-passed noise. */
function crunch(at: number, pitch: number, vol: number) {
  if (!ac || !noise) return;
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = pitch;
  band.Q.value = 1.2;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05 + Math.random() * 0.03);
  src.connect(band).connect(gain).connect(ac.destination);
  src.start(at, Math.random() * 0.15, 0.1);
}

/** "crnch-crnch-crnch": a few quick bites with slightly random pitch and timing. */
export function playMunch() {
  if (!ac) return;
  const now = ac.currentTime;
  const bites = 3 + Math.floor(Math.random() * 2);
  let t = now;
  for (let i = 0; i < bites; i++) {
    const pitch = 1400 + Math.random() * 1600;
    crunch(t, pitch, 0.5 - i * 0.07);
    // a second, lower layer makes each bite feel chewier
    crunch(t + 0.01, pitch * 0.45, 0.25);
    t += 0.09 + Math.random() * 0.05;
  }
}
