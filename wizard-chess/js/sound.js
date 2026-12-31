// Recorded clanks, hooves, bricks and fire (from sounds/), over a second set made on
// the spot from noise and simple tones, which plays if a recording has not loaded.
import { Music } from './music.js';

let audio, noise, out, music;
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
};
export const sound = {
  // 'wizard-chess-sound' is what the old Mute all button saved, for both at once.
  effects: (store.get('wizard-chess-effects') ?? store.get('wizard-chess-sound')) !== 'off', // battles, clocks and bells
  music: (store.get('wizard-chess-music') ?? store.get('wizard-chess-sound')) !== 'off',
  tense: false, // time is short, so the music steps back
  set(what, value) {
    if (this[what] === value) return;
    this[what] = value;
    if (what === 'effects') store.set('wizard-chess-effects', value ? 'on' : 'off');
    if (what === 'music') store.set('wizard-chess-music', value ? 'on' : 'off');
    playMusic();
  },
};

function playMusic() {
  if (!audio) return;
  if (sound.music && !document.hidden) (music ??= new Music(audio, out)).start(sound.tense ? 0.18 : 0.5);
  else music?.stop();
}
document.addEventListener('visibilitychange', playMusic);
for (const kind of ['pointerdown', 'click', 'keydown']) document.addEventListener(kind, () => wakeSound());

export function wakeSound() { // browsers only allow sound after a click
  if (audio) return audio.state === 'running' ? null : audio.resume();
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio = new Context();
  out = audio.createDynamicsCompressor();
  out.connect(audio.destination);
  noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  playMusic();
  loadClips();
}

// name: [how loud, the recordings to choose from]
const CLIPS = {
  step: [0.3, 'step'], thump: [0.8, 'thump'], clang: [0.6, 'clang1', 'clang2', 'clang3'], gallop: [0.65, 'gallop'], hooves: [0.85, 'hooves'],
  shatter: [0.95, 'bricks1', 'bricks2', 'bricks3'], spell: [0.6, 'spell'], fire: [0.95, 'fire'],
};
const clips = {};
function loadClips() {
  for (const file of Object.values(CLIPS).flatMap(([, ...files]) => files)) {
    fetch(new URL(`../sounds/${file}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
      .then(data => audio.decodeAudioData(data)).then(clip => { clips[file] = clip; }).catch(() => {});
  }
}
function playClip(name) {
  const [volume, ...files] = CLIPS[name], clip = clips[files[Math.floor(Math.random() * files.length)]];
  if (!clip || !ready()) return false;
  const source = audio.createBufferSource(), gain = audio.createGain();
  source.buffer = clip;
  source.playbackRate.value = 0.94 + Math.random() * 0.12; // never quite the same twice
  gain.gain.value = volume;
  source.connect(gain).connect(out);
  source.start();
  return true;
}

const ready = () => audio && sound.effects && audio.state === 'running';

// Filtered noise: wind, grit, fire. `q` narrows it to a hollow knock.
function rush(seconds, from, to, volume, type = 'lowpass', attack = 0.005, delay = 0, q = 0.7) {
  if (!ready()) return;
  const t = audio.currentTime + delay, source = audio.createBufferSource();
  const filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = noise;
  source.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  source.connect(filter).connect(gain).connect(out);
  source.start(t, Math.random());
  source.stop(t + seconds);
}
function tone(seconds, from, to, volume, type = 'sine', delay = 0) {
  if (!ready()) return;
  const t = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + seconds);
}

const vary = amount => 1 + (Math.random() - 0.5) * amount;

// Struck iron rings at several pitches that do not agree, the higher ones dying first.
function iron(pitch, volume, ring, delay = 0) {
  const root = pitch * vary(0.1);
  [[1, 1, 1], [1.52, 0.8, 0.8], [2.33, 0.6, 0.55], [3.19, 0.4, 0.35], [4.6, 0.22, 0.2]].forEach(([ratio, loud, long]) => {
    const f = root * ratio * vary(0.03);
    tone(ring * long, f, f * 0.985, volume * loud, 'triangle', delay);
  });
  rush(0.05, 1700, 700, volume * 1.6, 'bandpass', 0.002, delay);
}
// One brick or lump of stone knocking against another.
function brick(volume, delay, size = 1) {
  const f = (420 / size) * vary(0.7);
  rush(0.07 + size * 0.05, f, f * 0.6, volume * 2.4, 'bandpass', 0.002, delay, 3.5);
  tone(0.08 + size * 0.04, 150 / size * vary(0.4), 60 / size, volume, 'sine', delay);
}
const clop = (volume, delay) => { // an iron shoe on a flagstone
  rush(0.075, 620 * vary(0.2), 380, volume * 2.2, 'bandpass', 0.002, delay, 5);
  tone(0.07, 210 * vary(0.15), 110, volume, 'sine', delay);
};

export const sfx = {
  step: () => { tone(0.12, 100, 50, 0.25); rush(0.09, 700, 180, 0.14); iron(330, 0.012, 0.12, 0.02); }, // boots and mail
  thump: () => { tone(0.45, 75, 28, 0.7); rush(0.35, 420, 70, 0.4); brick(0.12, 0.03, 1.5); },
  grind: s => { rush(s, 210, 130, 0.4, 'lowpass', 0.1); rush(s, 340, 260, 0.1, 'bandpass', 0.15, 0, 4); },
  swish: () => rush(0.26, 260, 900, 0.22, 'bandpass', 0.12), // a heavy blade through the air
  clang: () => { iron(215, 0.13, 1.1); iron(290, 0.07, 0.7, 0.035); rush(0.22, 1300, 600, 0.05, 'bandpass', 0.03, 0.03, 2); }, // sword on armour, and a scrape
  gallop: () => { for (const [at, loud] of [[0, 0.2], [0.09, 0.26], [0.2, 0.3], [0.42, 0.24], [0.51, 0.3], [0.62, 0.36]]) clop(loud, at); },
  hooves: () => { clop(0.5, 0); clop(0.42, 0.07); tone(0.35, 80, 32, 0.5); rush(0.25, 400, 80, 0.25); },
  shatter: () => { // a wall coming down, then the last bricks settling
    tone(0.7, 65, 26, 0.7);
    rush(1.0, 700, 90, 0.55);
    for (let i = 0; i < 16; i++) {
      const late = (i / 16) ** 1.6;
      brick(0.34 * (1 - late * 0.75), late * 1.25 * vary(0.3), 0.8 + Math.random() * 1.2);
    }
  },
  spell: () => { // power gathering in the staff
    tone(1.0, 70, 165, 0.22, 'sawtooth');
    tone(1.0, 104, 247, 0.09, 'triangle');
    rush(1.0, 160, 1100, 0.2, 'bandpass', 0.8, 0, 1.5);
  },
  fire: () => { // and let go: a roar of flame
    tone(0.8, 95, 28, 0.75);
    rush(0.5, 1500, 260, 0.6, 'lowpass', 0.02);
    rush(1.5, 620, 120, 0.5, 'lowpass', 0.09, 0.05);
    for (let i = 0; i < 14; i++) rush(0.04, 900 * vary(0.8), 400, 0.2 * (1 - i / 16), 'bandpass', 0.002, 0.15 + i * 0.08 * vary(0.8), 3);
  },
  // The last seconds on the clock: a tick, then a tock, sharper from ten down.
  tick: left => {
    const last = left <= 10;
    tone(0.06, left % 2 ? 620 : 480, 360, last ? 0.32 : 0.15, 'triangle');
    if (last) tone(0.16, 110, 60, 0.35);
  },
  bell: times => { for (let i = 0; i < times; i++) for (const [f, v] of [[196, 0.2], [393, 0.12], [541, 0.07]]) tone(1.6, f, f, v, 'sine', i * 0.7); },
  // Time running backwards, then one note for each take-back that is left.
  rewind: left => {
    tone(0.45, 120, 440, 0.16, 'triangle');
    if (left === 0) tone(0.7, 110, 98, 0.26, 'triangle', 0.55);
    for (let i = 0; i < (left ?? 0); i++) tone(0.3, 392, 392, 0.16, 'triangle', 0.55 + i * 0.2);
  },
  chime: () => { [196, 247, 294].forEach((f, i) => tone(0.9, f, f, 0.14, 'triangle', i * 0.09)); },
};

for (const name of Object.keys(CLIPS)) {
  const made = sfx[name];
  sfx[name] = () => playClip(name) || made();
}
