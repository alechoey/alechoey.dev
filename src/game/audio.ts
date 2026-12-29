/**
 * Warm, zero-dependency WebAudio retro indie synth (muted by default).
 * Inspired by Celeste's soft filtered chiptune palette: low-pass filtered
 * triangle/sine voices, smooth attack/release envelopes, subtle pitch bends,
 * and a master compressor so overlapping triggers never clip.
 */
export class SoundFX {
  enabled = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensure(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return null;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    if (!this.master) {
      // Soft global warmth filter + gentle limiter to guarantee zero harsh clipping
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      const warmth = ctx.createBiquadFilter();
      warmth.type = "lowpass";
      warmth.frequency.value = 3400;
      warmth.Q.value = 0.55;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;

      masterGain.connect(warmth);
      warmth.connect(comp);
      comp.connect(ctx.destination);
      this.master = masterGain;
    }

    return { ctx, out: this.master };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Schedules a soft low-pass filtered tone with click-free attack and exponential decay.
   */
  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      type: OscillatorType;
      startTime: number;
      duration: number;
      freqStart: number;
      freqEnd?: number;
      freqMid?: { timeOffset: number; freq: number };
      peakGain: number;
      attack?: number;
      cutoff?: number;
      q?: number;
      detune?: number;
    },
  ): void {
    const {
      type,
      startTime,
      duration,
      freqStart,
      freqEnd,
      freqMid,
      peakGain,
      attack = 0.006,
      cutoff = 2400,
      q = 0.7,
      detune = 0,
    } = opts;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    if (detune !== 0) osc.detune.setValueAtTime(detune, startTime);

    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    if (freqMid) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqMid.freq),
        startTime + freqMid.timeOffset,
      );
    }
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        startTime + Math.max(attack + 0.005, duration * 0.85),
      );
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const safeAttack = Math.min(attack, duration * 0.4);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + safeAttack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  /**
   * Warm platformer jump: soft triangle pitch lift + subtle sine body.
   * Double jump adds an airy higher harmonic shimmer.
   */
  jump(doubleJump = false): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (doubleJump) {
      this.playTone(ctx, out, {
        type: "triangle",
        startTime: now,
        duration: 0.13,
        freqStart: 310,
        freqEnd: 650,
        peakGain: 0.075,
        attack: 0.005,
        cutoff: 2600,
      });
      // Airy fifth-to-octave shimmer
      this.playTone(ctx, out, {
        type: "sine",
        startTime: now + 0.012,
        duration: 0.14,
        freqStart: 465,
        freqEnd: 980,
        peakGain: 0.04,
        attack: 0.008,
        cutoff: 3000,
        detune: 4,
      });
    } else {
      this.playTone(ctx, out, {
        type: "triangle",
        startTime: now,
        duration: 0.115,
        freqStart: 210,
        freqEnd: 445,
        peakGain: 0.08,
        attack: 0.005,
        cutoff: 2100,
      });
      // Soft sub-octave warmth
      this.playTone(ctx, out, {
        type: "sine",
        startTime: now,
        duration: 0.09,
        freqStart: 120,
        freqEnd: 230,
        peakGain: 0.045,
        attack: 0.004,
        cutoff: 900,
      });
    }
  }

  /**
   * Cushioned rooftop footstep landing thump.
   */
  land(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Gentle low-end body thump
    this.playTone(ctx, out, {
      type: "sine",
      startTime: now,
      duration: 0.065,
      freqStart: 132,
      freqEnd: 56,
      peakGain: 0.055,
      attack: 0.003,
      cutoff: 420,
    });

    // Subtle filtered stone/brick dust tap
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(680, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.05);
  }

  /**
   * Springy, joyful awning/platform bounce with slight pre-dip pitch bend.
   */
  bounce(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Warm elastic sweep
    this.playTone(ctx, out, {
      type: "sine",
      startTime: now,
      duration: 0.21,
      freqStart: 185,
      freqMid: { timeOffset: 0.022, freq: 148 },
      freqEnd: 650,
      peakGain: 0.09,
      attack: 0.005,
      cutoff: 2200,
    });

    // Soft chiptune harmonic overtone
    this.playTone(ctx, out, {
      type: "triangle",
      startTime: now + 0.015,
      duration: 0.17,
      freqStart: 280,
      freqEnd: 880,
      peakGain: 0.04,
      attack: 0.008,
      cutoff: 2400,
      detune: 5,
    });
  }

  /**
   * Gentle, cozy Celeste-style major-9th arpeggio on landmark discovery.
   */
  discover(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const base = ctx.currentTime;

    // C5 -> E5 -> G5 -> B5 -> D6 warm major-9th bloom
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, i) => {
      const t = base + i * 0.058;
      const isLast = i === notes.length - 1;
      const dur = isLast ? 0.42 : 0.24;

      // Primary warm triangle voice
      this.playTone(ctx, out, {
        type: "triangle",
        startTime: t,
        duration: dur,
        freqStart: freq * 0.996,
        freqEnd: freq,
        peakGain: isLast ? 0.062 : 0.054,
        attack: 0.009,
        cutoff: 2300,
      });

      // Soft slightly detuned sine sparkle underneath
      this.playTone(ctx, out, {
        type: "sine",
        startTime: t + 0.006,
        duration: dur * 1.15,
        freqStart: freq,
        peakGain: isLast ? 0.036 : 0.026,
        attack: 0.014,
        cutoff: 2800,
        detune: 6,
      });
    });
  }

  /**
   * Adorable 2-note pitched Cardigan Corgi puppy yip!
   */
  bark(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const yips = [
      { offset: 0, start: 400, peak: 640, end: 355, dur: 0.082, gain: 0.062 },
      { offset: 0.095, start: 460, peak: 740, end: 410, dur: 0.092, gain: 0.056 },
    ];

    for (const yip of yips) {
      const t = now + yip.offset;
      // Soft rounded voice core
      this.playTone(ctx, out, {
        type: "triangle",
        startTime: t,
        duration: yip.dur,
        freqStart: yip.start,
        freqMid: { timeOffset: 0.024, freq: yip.peak },
        freqEnd: yip.end,
        peakGain: yip.gain,
        attack: 0.006,
        cutoff: 1650,
        q: 1.8,
      });
      // Tiny vocal warmth harmonic (gentle sawtooth heavily low-passed)
      this.playTone(ctx, out, {
        type: "sawtooth",
        startTime: t,
        duration: yip.dur * 0.85,
        freqStart: yip.start * 1.01,
        freqMid: { timeOffset: 0.024, freq: yip.peak * 1.01 },
        freqEnd: yip.end,
        peakGain: yip.gain * 0.28,
        attack: 0.007,
        cutoff: 1200,
        q: 2.2,
      });
    }
  }

  /**
   * Calm atmospheric swell when transitioning between world biomes.
   */
  biomeShift(): void {
    const audio = this.ensure();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Warm open-fifth pad chime (D4 + A4 -> soft D5 shimmer)
    this.playTone(ctx, out, {
      type: "sine",
      startTime: now,
      duration: 0.52,
      freqStart: 293.66,
      peakGain: 0.042,
      attack: 0.08,
      cutoff: 1400,
    });
    this.playTone(ctx, out, {
      type: "triangle",
      startTime: now + 0.04,
      duration: 0.56,
      freqStart: 440.0,
      peakGain: 0.032,
      attack: 0.09,
      cutoff: 1600,
      detune: 4,
    });
    this.playTone(ctx, out, {
      type: "sine",
      startTime: now + 0.11,
      duration: 0.48,
      freqStart: 587.33,
      peakGain: 0.024,
      attack: 0.08,
      cutoff: 1800,
      detune: -4,
    });
  }
}
