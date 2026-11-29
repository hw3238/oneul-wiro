export type BgmMode = 'piano' | 'rain' | 'fire';

export const BGM_LABEL: Record<BgmMode, string> = {
  piano: '잔잔한 피아노',
  rain: '창밖 빗소리',
  fire: '따뜻한 모닥불',
};

/**
 * 외부 음원 없이 Web Audio API 로 합성하는 배경음.
 * 피아노 아르페지오 / 비 / 모닥불 — 오프라인·APK 에서도 그대로 동작한다.
 */
export class BgmEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timers: number[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private nodes: AudioNode[] = [];
  private active = false;
  mode: BgmMode = 'piano';
  on = false;

  /** 테스트·디버그용 상태 요약 */
  get status() {
    return { on: this.on, mode: this.mode, ctx: this.ctx?.state ?? 'none', active: this.active };
  }

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** 첫 사용자 제스처 이후 호출되어야 브라우저가 소리를 허용한다 */
  async enable(mode: BgmMode): Promise<void> {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    this.mode = mode;
    this.on = true;
    if (!this.active) {
      this.active = true;
      this.build(mode);
    }
    this.fadeTo(0.3, 1.6);
  }

  async disable(): Promise<void> {
    this.on = false;
    this.fadeTo(0, 0.9);
    const ctx = this.ctx;
    window.setTimeout(() => {
      if (!this.on) {
        this.teardown();
        if (ctx && ctx.state === 'running') void ctx.suspend();
      }
    }, 1100);
  }

  async setMode(mode: BgmMode): Promise<void> {
    this.mode = mode;
    if (!this.on) return;
    const ctx = this.ctx;
    if (!ctx) return;
    this.master?.gain.cancelScheduledValues(ctx.currentTime);
    this.master?.gain.setTargetAtTime(0.02, ctx.currentTime, 0.25);
    window.setTimeout(() => {
      if (this.mode !== mode || !this.on) return;
      this.teardown();
      this.build(mode);
      this.fadeTo(0.3, 1.2);
    }, 420);
  }

  private fadeTo(value: number, seconds: number) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), t);
    this.master.gain.linearRampToValueAtTime(value, t + seconds);
  }

  private teardown() {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    this.sources.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    this.sources = [];
    this.nodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        /* noop */
      }
    });
    this.nodes = [];
    this.active = false;
  }

  private build(mode: BgmMode) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (mode === 'piano') this.buildPiano();
    if (mode === 'rain') this.buildRain();
    if (mode === 'fire') this.buildFire();
  }

  /* ----------------------------- 피아노 ----------------------------- */

  private buildPiano() {
    const ctx = this.ctx!;
    const reverb = ctx.createConvolver();
    reverb.buffer = this.impulse(2.6, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    const bus = ctx.createGain();
    bus.gain.value = 0.9;
    bus.connect(tone);
    tone.connect(this.master!);
    tone.connect(reverb);
    reverb.connect(wet);
    wet.connect(this.master!);
    this.nodes.push(bus, tone, reverb, wet);

    const scale = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5];
    const roots = [174.61, 261.63, 196.0, 220.0];
    let step = 2;
    let count = 0;

    const tick = () => {
      if (!this.on) return;
      count += 1;
      const now = ctx.currentTime + 0.05;
      // 낮게 깔리는 뿌리음
      if (count % 5 === 1) {
        this.pianoNote(now, roots[(count / 5) % roots.length | 0], 4.6, 0.16, bus);
      }
      // 아르페지오
      const move = [-1, 0, 1, 1, 0, -1, 2, -1][Math.floor(Math.random() * 8)];
      step = Math.min(scale.length - 1, Math.max(0, step + move));
      this.pianoNote(now, scale[step], 3.2 + Math.random() * 1.4, 0.24 + Math.random() * 0.08, bus);
      if (Math.random() > 0.62) {
        const second = Math.min(scale.length - 1, step + 1 + Math.floor(Math.random() * 2));
        this.pianoNote(now + 0.38 + Math.random() * 0.4, scale[second], 2.8, 0.14, bus);
      }
      this.timers.push(window.setTimeout(tick, 1700 + Math.random() * 1500));
    };
    tick();
  }

  private pianoNote(when: number, freq: number, dur: number, vel: number, out: AudioNode) {
    const ctx = this.ctx!;
    const partials: Array<[number, number]> = [
      [1, 1],
      [2.001, 0.32],
      [3.004, 0.13],
      [4.012, 0.06],
    ];
    partials.forEach(([mult, amp]) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      osc.detune.value = (Math.random() - 0.5) * 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vel * amp, when + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(when);
      osc.stop(when + dur + 0.05);
      this.sources.push(osc);
    });
  }

  private impulse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  /* ------------------------------ 비 ------------------------------- */

  private buildRain() {
    const ctx = this.ctx!;
    const noise = this.noiseBuffer('pink', 5);
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 950;
    band.Q.value = 0.55;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 5200;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(band);
    band.connect(low);
    low.connect(gain);
    gain.connect(this.master!);
    src.start();
    this.sources.push(src);
    this.nodes.push(band, low, gain);

    const drop = () => {
      if (!this.on) return;
      const now = ctx.currentTime + 0.02;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer('white', 0.14);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1700 + Math.random() * 1800;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.07 + Math.random() * 0.05, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      burst.connect(bp);
      bp.connect(g);
      g.connect(this.master!);
      burst.start(now);
      burst.stop(now + 0.2);
      this.sources.push(burst);
      this.timers.push(window.setTimeout(drop, 320 + Math.random() * 1500));
    };
    drop();
  }

  /* ---------------------------- 모닥불 ----------------------------- */

  private buildFire() {
    const ctx = this.ctx!;
    const brown = this.noiseBuffer('brown', 5);
    const src = ctx.createBufferSource();
    src.buffer = brown;
    src.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.42;
    src.connect(low);
    low.connect(gain);
    gain.connect(this.master!);
    src.start();
    this.sources.push(src);
    this.nodes.push(low, gain);

    const crackle = () => {
      if (!this.on) return;
      const now = ctx.currentTime + 0.01;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer('white', 0.09);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400 + Math.random() * 2600;
      bp.Q.value = 2.2;
      const g = ctx.createGain();
      const peak = 0.05 + Math.random() * 0.11;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + Math.random() * 0.12 + 0.03);
      burst.connect(bp);
      bp.connect(g);
      g.connect(this.master!);
      burst.start(now);
      burst.stop(now + 0.18);
      this.sources.push(burst);
      this.timers.push(window.setTimeout(crackle, 90 + Math.random() * 620));
    };
    for (let i = 0; i < 3; i += 1) crackle();
  }

  private noiseBuffer(kind: 'white' | 'pink' | 'brown', seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      if (kind === 'white') {
        data[i] = white * 0.6;
      } else if (kind === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      } else {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
    }
    return buf;
  }
}

export const bgm = new BgmEngine();
