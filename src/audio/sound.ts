import { SONGS, hz, type Song } from './songs.ts';

/** All sound is synthesized here. Nothing plays until the first touch, which is when browsers allow it. */
export class Sound {
  private ctx: AudioContext | null = null; private fxOut!: GainNode; private songOut!: GainNode; private noise!: AudioBuffer; private pops: AudioBuffer[] = [];
  private fxLevel = 0.8; private songLevel = 0.5; private last = new Map<string, number>(); private crowd = 0; private crowdAt = 0;
  private song: Song | null = null; private bar = 0; private barAt = 0; private quiet = false; private touched = false;

  /** Builds everything while the game loads. Doing it in the first touch would hold that touch up, and iOS drops a tap that takes too long. */
  build(): void {
    if (typeof AudioContext === 'undefined' || this.ctx) return;
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    // Play alongside the player's own music and respect the silent switch.
    if (session) try { session.type = 'ambient'; } catch { /* older iOS */ }
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 8; squash.attack.value = 0.002; squash.release.value = 0.12; squash.connect(ctx.destination);
    this.fxOut = ctx.createGain(); this.fxOut.connect(squash); this.songOut = ctx.createGain(); this.songOut.connect(squash); this.levels(this.fxLevel, this.songLevel);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (let v = 0; v < 6; v++) this.pops.push(this.makePop(v));
    this.barAt = ctx.currentTime + 0.1; void ctx.suspend().catch(() => {});
  }
  /** Call from any touch or key. Starts the audio, or wakes it after iOS puts it to sleep. */
  wake(): void {
    this.build(); if (!this.ctx) return; this.touched = true;
    if (this.ctx.state !== 'running' && !this.quiet) void this.ctx.resume().catch(() => {});
  }
  get state(): string { return this.ctx?.state ?? 'none'; }
  /** Silence while the page is hidden. */
  sleep(on: boolean): void { this.quiet = on; if (!this.ctx) return; if (on) void this.ctx.suspend(); else if (this.touched) void this.ctx.resume().catch(() => {}); }
  levels(fx: number, song: number): void {
    this.fxLevel = fx; this.songLevel = song;
    if (this.ctx) { this.fxOut.gain.setTargetAtTime(fx * fx * 1.1, this.ctx.currentTime, 0.03); this.songOut.gain.setTargetAtTime(song * song * 0.6, this.ctx.currentTime, 0.05); }
  }
  /** One rubbery snap: a tick of noise over a tone that drops fast. */
  private makePop(v: number): AudioBuffer {
    const ctx = this.ctx!, sr = ctx.sampleRate, n = Math.round(sr * 0.085), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = 260 + (1150 + v * 90) * Math.exp(-t * 90); ph += (f / sr) * Math.PI * 2;
      const raw = Math.random() * 2 - 1; lp += (raw - lp) * 0.55;
      d[i] = Math.min(1, i / (sr * 0.0006)) * (Math.sin(ph) * 0.62 * Math.exp(-t * 52) + lp * 0.75 * Math.exp(-t * 210));
    }
    return b;
  }
  /** Limits how often a sound may repeat, so crowds stay crisp instead of turning into noise. */
  private gate(id: string, gap: number): boolean {
    if (!this.ctx || this.ctx.state !== 'running' || this.fxLevel <= 0) return false;
    const now = this.ctx.currentTime; if (now - (this.last.get(id) ?? -1) < gap) return false;
    this.last.set(id, now); return true;
  }
  pop(kind: number): void {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    // The more pops lately, the quieter and rarer each one gets.
    const now = ctx.currentTime; this.crowd = this.crowd * Math.exp(-(now - this.crowdAt) * 7) + 1; this.crowdAt = now;
    if (!this.gate('pop', this.crowd > 12 ? 0.045 : this.crowd > 5 ? 0.028 : 0.012)) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = this.pops[(Math.random() * 6) | 0];
    s.playbackRate.value = (0.86 + Math.random() * 0.34) * (1.12 - Math.min(12, kind) * 0.022); g.gain.value = 0.62 / (1 + this.crowd * 0.07);
    s.connect(g).connect(this.fxOut); s.start();
  }
  private tone(f0: number, f1: number, t: number, vol: number, type: OscillatorType = 'sine', delay = 0, out = this.fxOut, attack = 0.004): void {
    const ctx = this.ctx!, at = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + t);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + t); o.connect(g).connect(out); o.start(at); o.stop(at + t + 0.02);
  }
  private hiss(freq: number, q: number, t: number, vol: number, type: BiquadFilterType = 'bandpass', delay = 0, f1 = freq, out = this.fxOut): void {
    const ctx = this.ctx!, at = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(f1, at + t); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.5); s.stop(at + t + 0.02);
  }
  play(id: string): void {
    if (this.ctx?.state !== 'running') return;
    const G = (gap: number) => this.gate(id, gap), notes = (ns: string[], step: number, len: number, vol: number, type: OscillatorType = 'triangle') => ns.forEach((n, i) => this.tone(hz(n), hz(n), len, vol, type, i * step));
    switch (id) {
      case 'click': if (G(0.03)) this.tone(760, 520, 0.05, 0.16, 'triangle'); break;
      case 'no': if (G(0.12)) { this.tone(230, 170, 0.12, 0.26, 'triangle'); this.tone(200, 150, 0.14, 0.2, 'triangle', 0.09); } break;
      case 'place': if (G(0.05)) { this.tone(190, 85, 0.16, 0.6); this.hiss(1500, 0.7, 0.13, 0.22, 'bandpass', 0.01, 500); this.tone(520, 780, 0.09, 0.14, 'triangle', 0.07); } break;
      case 'upgrade': if (G(0.05)) { notes(['g4', 'b4', 'd5', 'g5'], 0.055, 0.22, 0.2); this.hiss(5200, 1.5, 0.3, 0.05, 'bandpass', 0.12, 9000); } break;
      case 'sell': if (G(0.05)) notes(['b5', 'e6', 'b5'], 0.05, 0.12, 0.12, 'square'); break;
      case 'start': if (G(0.2)) notes(['d5', 'g5', 'b5'], 0.085, 0.24, 0.2); break;
      case 'clear': if (G(0.3)) notes(['g5', 'b5', 'd6', 'g6'], 0.075, 0.4, 0.13, 'sine'); break;
      case 'leak': if (G(0.14)) { this.tone(330, 120, 0.3, 0.42, 'triangle'); this.hiss(700, 0.8, 0.2, 0.2, 'lowpass', 0, 200); } break;
      case 'boss': if (G(0.8)) { for (const [f, d] of [[98, 0], [98, 0.22], [73.4, 0.44]]) { this.tone(f, f * 0.98, 0.5, 0.3, 'sawtooth', d); this.tone(f * 2, f * 2, 0.4, 0.12, 'triangle', d); } } break;
      case 'bossPop': if (G(0.15)) { this.tone(210, 38, 0.6, 0.9); this.hiss(1100, 0.5, 0.5, 0.6, 'lowpass', 0, 120); this.hiss(3500, 0.8, 0.12, 0.4); } break;
      case 'blast': if (G(0.055)) { this.tone(150 + Math.random() * 40, 48, 0.17, 0.42); this.hiss(900, 0.6, 0.13, 0.26, 'lowpass', 0, 200); } break;
      case 'shot': if (G(0.06)) this.hiss(2300 + Math.random() * 900, 2.2, 0.05, 0.08, 'bandpass', 0, 1100); break;
      case 'dart': if (G(0.08)) this.hiss(3400, 3, 0.09, 0.16, 'bandpass', 0, 900); break;
      case 'frost': if (G(0.16)) { for (let i = 0; i < 3; i++) this.tone(1800 + Math.random() * 1700, 1500, 0.22, 0.05, 'sine', i * 0.035); this.hiss(6500, 1, 0.22, 0.05); } break;
      case 'heat': if (G(0.12)) this.hiss(520, 0.7, 0.2, 0.17, 'bandpass', 0, 1500); break;
      case 'gust': if (G(0.2)) this.hiss(420, 1.2, 0.4, 0.26, 'bandpass', 0, 1300); break;
      case 'roll': if (G(0.25)) this.hiss(150, 1, 0.5, 0.5, 'lowpass', 0, 90); break;
      case 'tink': if (G(0.09)) this.tone(2500 + Math.random() * 500, 2300, 0.06, 0.08, 'square'); break;
      case 'crack': if (G(0.07)) this.hiss(1700, 4, 0.05, 0.22); break;
      case 'ability': if (G(0.2)) { notes(['d4', 'g4', 'd5', 'g5', 'd6'], 0.05, 0.5, 0.2, 'sawtooth'); this.hiss(500, 0.6, 0.7, 0.34, 'bandpass', 0, 4200); } break;
      case 'win': notes(['g4', 'b4', 'd5', 'g5', 'd5', 'g5', 'b5'], 0.14, 0.5, 0.24); notes(['g3', 'd4', 'g4'], 0.28, 0.9, 0.2, 'sine'); break;
      case 'lose': notes(['e4', 'd4', 'c4', 'g3'], 0.24, 0.55, 0.24); break;
      case 'unlock': notes(['c5', 'e5', 'g5', 'c6', 'e6'], 0.07, 0.45, 0.18); break;
    }
  }

  // ---- Music ----

  tune(id: keyof typeof SONGS): void { const s = SONGS[id]; if (s === this.song) return; this.song = s; this.bar = 0; if (this.ctx) this.barAt = Math.max(this.ctx.currentTime + 0.15, this.barAt); }
  /** Call often. Writes the next bar shortly before it is due. */
  tick(): void {
    const ctx = this.ctx, s = this.song; if (!ctx || ctx.state !== 'running' || !s) return;
    if (this.barAt < ctx.currentTime - 0.2) this.barAt = ctx.currentTime + 0.05;
    if (this.barAt > ctx.currentTime + 0.35) return;
    const e = 30 / s.bpm, at0 = this.barAt - ctx.currentTime, when = (i: number) => at0 + i * e + (i % 2 ? s.swing * e : 0), out = this.songOut; this.barAt += e * 8;
    if (this.songLevel <= 0) { this.bar++; return; }
    const [bass, chord] = s.bars[this.bar % s.bars.length], rep = Math.floor(this.bar / s.lead.length);
    this.tone(hz(bass), hz(bass), e * 3, 0.5, 'triangle', when(0), out, 0.01); this.tone(hz(bass), hz(bass), e * 1.6, 0.34, 'triangle', when(5), out, 0.01);
    const cs = chord.split(' '); [2, 3, 6, 7].forEach((i, k) => this.tone(hz(cs[k % cs.length]), hz(cs[k % cs.length]), e * 1.8, 0.13, 'triangle', when(i), out, 0.008));
    // The tune rests every fourth time round, which keeps a long game from wearing it out.
    if (rep % 4 !== 3) { let i = 0; for (const tk of s.lead[this.bar % s.lead.length].split(' ')) { const [n, len] = tk.split(':'); if (n !== '-') this.voice(s.voice, hz(n), +len * e, when(i)); i += +len; } }
    if (s.drums) { for (const i of [0, 4]) this.tone(95, 45, 0.13, 0.42, 'sine', when(i), out); for (const i of [1, 2, 3, 5, 6, 7]) this.hiss(7000, 1, 0.035, i % 2 ? 0.05 : 0.09, 'highpass', when(i), 7000, out); for (const i of [2, 6]) this.hiss(1900, 1.4, 0.07, 0.11, 'bandpass', when(i), 1500, out); }
    this.bar++;
  }
  private voice(v: Song['voice'], f: number, len: number, at: number): void {
    const out = this.songOut;
    if (v === 'pluck') { this.tone(f, f, Math.max(0.3, len * 1.2), 0.36, 'triangle', at, out); this.tone(f * 3, f * 3, 0.09, 0.09, 'sine', at, out); }
    if (v === 'bell') { this.tone(f, f, len * 1.8 + 0.4, 0.28, 'sine', at, out); this.tone(f * 2.76, f * 2.76, 0.5, 0.06, 'sine', at, out); this.tone(f * 2, f * 2, len, 0.07, 'sine', at, out); }
    if (v === 'reed') { this.tone(f, f, len * 1.15 + 0.1, 0.2, 'triangle', at, out, 0.05); this.tone(f * 2, f * 2, len, 0.045, 'sine', at, out, 0.06); this.tone(f * 1.003, f * 1.003, len * 1.1 + 0.1, 0.1, 'sine', at, out, 0.06); }
  }
}
