// Every sound is made on the spot from noise and simple tones: no audio files.
import { Music } from './music.js';

let audio, noise, out, music;
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
};
export const sound = {
  on: store.get('wizard-chess-sound') !== 'off',     // everything
  music: store.get('wizard-chess-music') !== 'off',
  tense: false, // time is short, so the music steps back
  set(what, value) {
    if (this[what] === value) return;
    this[what] = value;
    if (what === 'on') store.set('wizard-chess-sound', value ? 'on' : 'off');
    if (what === 'music') store.set('wizard-chess-music', value ? 'on' : 'off');
    playMusic();
  },
};

function playMusic() {
  if (!audio) return;
  if (sound.on && sound.music && !document.hidden) (music ??= new Music(audio, out)).start(sound.tense ? 0.18 : 0.5);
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
}

const ready = () => audio && sound.on && audio.state === 'running';

function rush(seconds, from, to, volume, type = 'lowpass', attack = 0.005) {
  if (!ready()) return;
  const t = audio.currentTime, source = audio.createBufferSource();
  const filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = noise;
  filter.type = type;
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

export const sfx = {
  step: () => { tone(0.12, 110, 55, 0.25); rush(0.08, 900, 200, 0.12); },
  thump: () => { tone(0.4, 85, 30, 0.7); rush(0.3, 600, 80, 0.4); },
  grind: s => rush(s, 260, 170, 0.35, 'lowpass', 0.1),
  swish: () => rush(0.22, 700, 3200, 0.2, 'bandpass', 0.08),
  clang: () => { for (const f of [820, 1370, 2210]) tone(0.5, f, f * 0.98, 0.07, 'triangle'); },
  shatter: () => { rush(0.9, 3800, 180, 0.6); tone(0.5, 70, 28, 0.6); rush(0.4, 5000, 1500, 0.2, 'highpass'); },
  spell: () => { tone(0.7, 240, 960, 0.12); tone(0.7, 362, 1440, 0.08, 'triangle'); },
  // The last seconds on the clock: a tick, then a tock, sharper from ten down.
  tick: left => {
    const last = left <= 10;
    tone(0.06, left % 2 ? 1250 : 950, 700, last ? 0.32 : 0.15, 'triangle');
    if (last) tone(0.16, 110, 60, 0.35);
  },
  bell: times => { for (let i = 0; i < times; i++) for (const [f, v] of [[440, 0.16], [881, 0.09], [1213, 0.05]]) tone(1.6, f, f, v, 'sine', i * 0.7); },
  // Time running backwards, then one note for each take-back that is left.
  rewind: left => {
    tone(0.45, 240, 980, 0.12, 'triangle');
    if (left === 0) tone(0.7, 196, 185, 0.2, 'triangle', 0.55);
    for (let i = 0; i < (left ?? 0); i++) tone(0.25, 784, 784, 0.13, 'triangle', 0.55 + i * 0.2);
  },
  chime: () => { [523, 659, 784].forEach((f, i) => tone(0.5, f, f, 0.09, 'triangle', i * 0.09)); },
};
