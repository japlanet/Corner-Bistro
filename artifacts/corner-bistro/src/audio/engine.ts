/**
 * All sound in the game, synthesised with Web Audio so nothing has to be
 * downloaded and it all works offline: soft pops and bells for the board,
 * a sizzle for cooking, and a slow café tune, scheduled a little ahead of
 * time so it never stutters.
 *
 * iOS only allows audio to start inside a user gesture, so `unlock()` is
 * called from the first press.
 */

type Osc = OscillatorType;

interface ToneOptions {
  freq: number;
  freqEnd?: number;
  type?: Osc;
  duration: number;
  start?: number;
  gain?: number;
  attack?: number;
  lowpass?: number;
  vibrato?: number;
  dest?: AudioNode;
}

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private unlocked = false;

  sfxEnabled = true;
  musicEnabled = true;

  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private nextStepTime = 0;
  private step = 0;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(master);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.15;
      this.musicGain.connect(master);
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.ctx = ctx;
      return ctx;
    } catch {
      return null;
    }
  }

  /** Call from a user gesture. Creates and resumes the context, starts music if wanted. */
  unlock(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    ctx.resume().catch(() => undefined);
    this.unlocked = true;
    if (this.musicEnabled) this.startMusic();
  }

  setHidden(hidden: boolean): void {
    if (!this.ctx || !this.unlocked) return;
    if (hidden) this.ctx.suspend().catch(() => undefined);
    else this.ctx.resume().catch(() => undefined);
  }

  /** Sound is an extra: if the iPad's audio is interrupted and a call throws, skip the sound, never the game. */
  private tone(o: ToneOptions): void {
    try {
      this.toneUnsafe(o);
    } catch {}
  }

  private toneUnsafe(o: ToneOptions): void {
    const ctx = this.ctx;
    const dest = o.dest ?? this.sfxGain;
    if (!ctx || !dest) return;
    const t0 = ctx.currentTime + (o.start ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t0 + o.duration);
    const attack = o.attack ?? 0.01;
    const peak = o.gain ?? 0.2;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + o.duration);
    let node: AudioNode = osc;
    if (o.lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = o.lowpass;
      node.connect(lp);
      node = lp;
    }
    if (o.vibrato) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 6;
      lfoGain.gain.value = o.vibrato;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + o.duration + 0.05);
    }
    node.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + o.duration + 0.05);
  }

  private burst(duration: number, start: number, gain: number, filterFreq: number, type: BiquadFilterType = "lowpass"): void {
    try {
      this.burstUnsafe(duration, start, gain, filterFreq, type);
    } catch {}
  }

  private burstUnsafe(duration: number, start: number, gain: number, filterFreq: number, type: BiquadFilterType = "lowpass"): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.sfxGain) return;
    const t0 = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  private bell(freq: number, start: number, duration: number, gain: number, dest?: AudioNode): void {
    this.tone({ freq, duration, start, gain, attack: 0.004, dest });
    this.tone({ freq: freq * 2.76, duration: duration * 0.45, start, gain: gain * 0.25, attack: 0.004, dest });
    this.tone({ freq: freq * 5.4, duration: duration * 0.2, start, gain: gain * 0.08, attack: 0.002, dest });
  }

  private marimba(freq: number, at: number, duration: number, gain: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const start = at - ctx.currentTime;
    this.tone({ freq, duration, start, gain, attack: 0.005, lowpass: 2600, dest: this.musicGain });
    this.tone({ freq: freq * 3.9, duration: duration * 0.35, start, gain: gain * 0.12, attack: 0.003, dest: this.musicGain });
  }

  private guard(): boolean {
    return this.sfxEnabled && !!this.ctx;
  }

  // -----------------------------------------------------------------------
  // Effects
  // -----------------------------------------------------------------------

  /** An ingredient hops out of a generator. */
  playSpawn(): void {
    if (!this.guard()) return;
    const f = 380 + Math.random() * 90;
    this.tone({ freq: f, freqEnd: f * 1.7, duration: 0.09, gain: 0.13, attack: 0.004 });
  }

  /** Two become one. Higher steps ring higher. */
  playMerge(tier: number): void {
    if (!this.guard()) return;
    const root = 67 + [0, 0, 2, 4, 7, 9][Math.min(tier, 5)];
    this.bell(midiHz(root), 0, 0.3, 0.16);
    this.bell(midiHz(root + 7), 0.06, 0.4, 0.13);
  }

  /** Two different things make a dish. */
  playCombine(): void {
    if (!this.guard()) return;
    [67, 71, 74, 79].forEach((m, i) => this.bell(midiHz(m), i * 0.055, 0.45, 0.14));
  }

  /** Into the pan. */
  playInsert(): void {
    if (!this.guard()) return;
    this.tone({ freq: 260, freqEnd: 130, duration: 0.12, gain: 0.22, attack: 0.004 });
    this.burst(0.05, 0.02, 0.08, 900);
  }

  playSizzle(): void {
    if (!this.guard()) return;
    this.burst(1.3, 0, 0.045, 5200, "highpass");
    for (let i = 0; i < 7; i++) this.burst(0.03, 0.1 + i * 0.16 + Math.random() * 0.08, 0.05, 3000, "bandpass");
  }

  playCooked(): void {
    if (!this.guard()) return;
    this.bell(midiHz(84), 0, 0.6, 0.16);
  }

  /** A happy customer: till bell and a little run. */
  playServe(): void {
    if (!this.guard()) return;
    [72, 76, 79, 84].forEach((m, i) => this.bell(midiHz(m), i * 0.07, 0.5, 0.16));
    this.burst(0.08, 0.3, 0.06, 6000, "highpass");
    this.bell(midiHz(96), 0.32, 0.6, 0.08);
  }

  playLevel(): void {
    if (!this.guard()) return;
    [67, 72, 76, 79, 76, 79, 84].forEach((m, i) => this.bell(midiHz(m), i * 0.1, 0.6, 0.17));
    for (const m of [60, 64, 67, 72]) this.tone({ freq: midiHz(m), type: "triangle", duration: 1.3, start: 0.65, gain: 0.06, attack: 0.06 });
  }

  playMove(): void {
    if (!this.guard()) return;
    this.tone({ freq: 300, freqEnd: 240, type: "triangle", duration: 0.06, gain: 0.09, attack: 0.004 });
  }

  playBin(): void {
    if (!this.guard()) return;
    this.burst(0.16, 0, 0.12, 1400);
    this.tone({ freq: 180, freqEnd: 90, duration: 0.14, start: 0.05, gain: 0.16, attack: 0.004 });
  }

  /** Not possible: a soft double boop. */
  playNope(): void {
    if (!this.guard()) return;
    this.tone({ freq: 220, freqEnd: 180, type: "triangle", duration: 0.12, gain: 0.12, attack: 0.01 });
    this.tone({ freq: 190, freqEnd: 150, type: "triangle", duration: 0.16, start: 0.13, gain: 0.12, attack: 0.01 });
  }

  /** A button tap. */
  playTick(): void {
    if (!this.guard()) return;
    this.tone({ freq: 900, freqEnd: 700, duration: 0.05, gain: 0.07, attack: 0.003 });
  }

  // -----------------------------------------------------------------------
  // Background tune
  // -----------------------------------------------------------------------

  setMusic(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled && this.unlocked) this.startMusic();
    if (!enabled) this.stopMusic();
  }

  private startMusic(): void {
    const ctx = this.ensure();
    if (!ctx || this.musicTimer) return;
    this.step = 0;
    this.nextStepTime = ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.schedule(), 90);
  }

  stopMusic(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextStepTime < ctx.currentTime + 0.3) {
      this.playStep(this.step % TUNE_STEPS, this.nextStepTime);
      this.step += 1;
      this.nextStepTime += EIGHTH;
    }
  }

  private playStep(i: number, at: number): void {
    const melody = MELODY[i];
    if (melody) this.marimba(midiHz(melody), at, 0.9, 0.2);
    const [root, ...chord] = CHORDS[Math.floor(i / 8) % CHORDS.length];
    const inBar = i % 8;
    // Bossa-style bass, with the chord brushed in off the beat.
    if (inBar === 0 || inBar === 3 || inBar === 4) this.marimba(midiHz(root - (inBar === 0 ? 12 : inBar === 3 ? 5 : 12)), at, 0.9, inBar === 3 ? 0.12 : 0.2);
    if (inBar === 1 || inBar === 3 || inBar === 6) for (const m of chord) this.marimba(midiHz(m), at, 0.45, 0.055);
  }
}

// 100 beats per minute, eighth-note grid, eight bars, plenty of rests.
const EIGHTH = 60 / 100 / 2;
const TUNE_STEPS = 64;
const MELODY: number[] = [
  79, 0, 0, 76, 0, 0, 74, 0,
  76, 0, 0, 0, 0, 0, 72, 0,
  74, 0, 0, 77, 0, 0, 81, 0,
  79, 0, 0, 0, 0, 0, 0, 0,
  76, 0, 0, 79, 0, 0, 83, 0,
  81, 0, 0, 0, 79, 0, 76, 0,
  77, 0, 0, 74, 0, 0, 71, 0,
  72, 0, 0, 0, 0, 0, 0, 0,
];
/** Bass note first, then the chord, as MIDI notes. */
const CHORDS = [
  [60, 64, 67, 71], // Cmaj7
  [57, 64, 67, 72], // Am7
  [62, 65, 69, 72], // Dm7
  [55, 65, 69, 71], // G9
  [64, 62, 67, 71], // Em7
  [57, 64, 67, 72], // Am7
  [62, 65, 69, 72], // Dm7 to G
  [60, 64, 67, 71], // Cmaj7
];

export const audio = new AudioEngine();
