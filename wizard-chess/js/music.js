// Slow lofi music, composed bar by bar as it plays: a mellow electric piano,
// a music box, soft bass and dusty drums, all heard through an old tape.
const TEMPO = 72, STEP = 60 / TEMPO / 4, BAR = STEP * 16; // sixteen steps to a bar
const SWING = STEP * 0.32; // every other step comes late

// Chords as MIDI notes, the bass note first. Each row is a four-bar phrase in A minor.
const PHRASES = [
  [[33, 55, 59, 60, 64], [29, 57, 60, 64, 67], [38, 53, 57, 60, 64], [28, 56, 59, 62, 65]],
  [[33, 55, 59, 60, 64], [36, 55, 59, 62, 64], [29, 57, 60, 64, 67], [31, 53, 57, 59, 64]],
  [[38, 53, 57, 60, 64], [31, 53, 57, 59, 64], [36, 55, 59, 62, 64], [33, 55, 59, 60, 67]],
];
const SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88]; // the music box keeps to these
const hertz = note => 440 * 2 ** ((note - 69) / 12);

export class Music {
  // `ctx` may also be an OfflineAudioContext, to write the music to a file.
  constructor(ctx, out) {
    this.ctx = ctx;
    this.level = ctx.createGain();
    this.level.gain.value = 0;
    this.level.connect(out);
    this.tape = ctx.createBiquadFilter(); // worn tape loses its top end
    this.tape.type = 'lowpass';
    this.tape.frequency.value = 2900;
    this.tape.connect(this.level);

    this.wow = ctx.createOscillator(); // and its speed drifts, so the pitch does too
    this.wow.frequency.value = 0.45;
    this.drift = ctx.createGain();
    this.drift.gain.value = 7; // hundredths of a semitone
    this.wow.connect(this.drift);
    this.wow.start();

    this.echo = ctx.createDelay(2);
    this.echo.delayTime.value = STEP * 6;
    const again = ctx.createGain();
    again.gain.value = 0.38;
    this.echo.connect(again).connect(this.echo);
    this.echo.connect(this.tape);

    const length = ctx.sampleRate * 5;
    this.hiss = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const crackle = ctx.createBuffer(1, length, ctx.sampleRate), dust = crackle.getChannelData(0);
    for (let i = 0; i < length; i++) dust[i] = (Math.random() * 2 - 1) * 0.004;
    for (let n = 0; n < 45; n++) {
      const at = Math.floor(Math.random() * (length - 60)), size = 0.03 + Math.random() ** 4 * 0.2;
      for (let i = 0; i < 40; i++) dust[at + i] += size * (Math.random() * 2 - 1) * (1 - i / 40);
    }
    const needle = ctx.createBufferSource();
    needle.buffer = crackle;
    needle.loop = true;
    needle.connect(this.level);
    needle.start();

    this.bar = 0;
    this.next = null;
    this.tune = 3; // where the music box is in its scale
  }

  start(volume = 0.5) {
    this.fade(volume, 2);
    if (this.timer) return;
    this.timer = setInterval(() => this.compose(), 200);
    this.compose();
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.fade(0, 0.4);
  }
  fade(volume, seconds) {
    const { gain } = this.level, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(volume, now, seconds / 3);
  }

  // Write the next bar a little before it is due.
  compose(until = this.ctx.currentTime + 1.5) {
    if (this.next === null || this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.1;
    while (this.next < until) {
      this.playBar(this.next, this.bar++);
      this.next += BAR;
    }
  }

  playBar(start, bar) {
    const at = step => start + step * STEP + (step % 2 ? SWING : 0) + Math.random() * 0.008;
    const chance = p => Math.random() < p;
    const [root, ...chord] = PHRASES[[0, 0, 1, 2][Math.floor(bar / 4) % 4]][bar % 4];
    const quiet = bar < 2 || bar % 16 >= 14; // the drums rest now and then

    chord.forEach((note, i) => this.keys(note, at(0) + i * 0.018, BAR * 0.62, 0.075));
    chord.slice(1).forEach((note, i) => this.keys(note, at(10) + i * 0.012, BAR * 0.3, 0.045));
    this.bass(root, at(0), STEP * 6);
    this.bass(root + (chance(0.4) ? 7 : 0), at(chance(0.5) ? 7 : 10), STEP * 4);

    if (!quiet) {
      for (const step of [0, 7, 10]) if (step !== 7 || chance(0.6)) this.kick(at(step));
      for (const step of [4, 12]) this.noise(at(step) + 0.012, 0.16, 1900, 'bandpass', 0.2);
      for (let step = 0; step < 16; step += 2) this.noise(at(step), step % 4 ? 0.07 : 0.035, 6500, 'highpass', step % 4 ? 0.035 : 0.055);
      if (chance(0.4)) this.noise(at(15), 0.03, 6500, 'highpass', 0.03);
    }

    // The music box wanders up and down the scale, leaving plenty of room.
    if (bar % 8 > 1) {
      for (const step of [2, 4, 6, 9, 12, 14]) {
        if (!chance(0.42)) continue;
        this.tune = Math.max(0, Math.min(SCALE.length - 1, this.tune + Math.floor(Math.random() * 5) - 2));
        const note = SCALE[this.tune]; // leave out any that would grate on the chord
        if (!chord.some(n => [1, 11].includes((note - n + 120) % 12))) this.box(note, at(step));
      }
    }
  }

  voice(type, note, t, attack, hold, volume, { detune = 0, wave = true, into = this.tape } = {}) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = hertz(note);
    osc.detune.value = detune;
    if (wave) this.drift.connect(osc.detune);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + hold);
    osc.connect(gain).connect(into);
    osc.start(t);
    osc.stop(t + hold);
    osc.onended = () => { gain.disconnect(); if (wave) this.drift.disconnect(osc.detune); };
  }
  keys(note, t, hold, volume) {
    this.voice('triangle', note, t, 0.02, hold, volume, { detune: -5 });
    this.voice('sine', note, t, 0.015, hold, volume, { detune: 5 });
    this.voice('sine', note + 12, t, 0.005, hold * 0.35, volume * 0.35);
  }
  bass(note, t, hold) {
    this.voice('sine', note, t, 0.02, hold, 0.3);
    this.voice('triangle', note + 12, t, 0.02, hold * 0.7, 0.06); // so small speakers can carry it
  }
  box(note, t) {
    for (const into of [this.tape, this.echo]) this.voice('sine', note, t, 0.004, 1.1, into === this.echo ? 0.035 : 0.075, { into });
    this.voice('sine', note + 24, t, 0.002, 0.25, 0.018);
  }
  kick(t) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    gain.gain.setValueAtTime(0.42, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    osc.connect(gain).connect(this.tape);
    osc.start(t);
    osc.stop(t + 0.27);
  }
  noise(t, seconds, pitch, type, volume) {
    const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    source.buffer = this.hiss;
    filter.type = type;
    filter.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    source.connect(filter).connect(gain).connect(type === 'highpass' ? this.level : this.tape);
    source.start(t, Math.random() * 4);
    source.stop(t + seconds);
  }
}
