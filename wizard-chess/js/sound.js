// Every sound is made on the spot from noise and simple tones: no audio files.
let audio, noise, out;
export const sound = { on: true };

export function wakeSound() { // browsers only allow sound after a click
  if (audio) return audio.resume();
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio = new Context();
  out = audio.createDynamicsCompressor();
  out.connect(audio.destination);
  noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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
  chime: () => { [523, 659, 784].forEach((f, i) => tone(0.5, f, f, 0.09, 'triangle', i * 0.09)); },
};
