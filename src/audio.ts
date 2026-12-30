export type MusicTheme = 'none' | 'calm' | 'night' | 'cafe' | 'dance' | 'festival';
export type SfxName = 'click' | 'coin' | 'good' | 'bad' | 'plant' | 'water' | 'catch' | 'pop' | 'magic';

interface ThemeDef {
  bpm: number;
  lead: (number | null)[];
  bass: (number | null)[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadGain: number;
}

const THEMES: Record<Exclude<MusicTheme, 'none'>, ThemeDef> = {
  calm: {
    bpm: 84, leadWave: 'triangle', bassWave: 'sine', leadGain: 0.16,
    lead: [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 11, 9, 7, 4, null],
    bass: [0, null, null, null, -5, null, null, null, -3, null, null, null, -5, null, null, null],
  },
  night: {
    bpm: 70, leadWave: 'sine', bassWave: 'triangle', leadGain: 0.17,
    lead: [0, 3, 7, 3, 10, 7, 3, 0, 5, 8, 12, 8, 7, 3, 0, null],
    bass: [0, null, null, null, -4, null, null, null, -5, null, null, null, -7, null, null, null],
  },
  cafe: {
    bpm: 96, leadWave: 'triangle', bassWave: 'sine', leadGain: 0.13,
    lead: [0, 7, 10, 7, 12, 10, 7, 5, 3, 7, 10, 14, 12, 10, 7, 10],
    bass: [0, null, -5, null, -3, null, -7, null, 0, null, -5, null, -3, -7, -5, null],
  },
  dance: {
    bpm: 126, leadWave: 'square', bassWave: 'sawtooth', leadGain: 0.08,
    lead: [12, null, 12, 15, null, 12, 19, null, 17, null, 15, null, 12, 10, 12, null],
    bass: [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, -5, -5, 7, 12],
  },
  festival: {
    bpm: 112, leadWave: 'square', bassWave: 'triangle', leadGain: 0.09,
    lead: [0, 4, 7, 12, 7, 4, 0, 4, 5, 9, 12, 9, 7, 4, 0, null],
    bass: [0, null, 0, null, -5, null, -5, null, -3, null, -3, null, -7, null, -7, 7],
  },
};
const LEAD_BASE = 261.63;
const BASS_BASE = 98;

function midiToHz(semi: number, base: number): number {
  return base * Math.pow(2, semi / 12);
}

/** Âm thanh tự tạo bằng WebAudio: hiệu ứng ngắn và nhạc nền lặp theo chủ đề. */
export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private theme: MusicTheme = 'none';
  sfxOn = true;
  musicOn = true;

  get unlocked(): boolean {
    return !!this.ctx;
  }

  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume?.();
      return;
    }
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.55 : 0;
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? 0.8 : 0;
      this.sfxBus.connect(this.master);
      this.nextTime = this.ctx.currentTime + 0.1;
      this.timer = window.setInterval(() => this.schedule(), 60);
    } catch {
      this.ctx = null;
    }
  }

  setMusic(theme: MusicTheme): void {
    if (theme === this.theme) return;
    this.theme = theme;
    this.step = 0;
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.08;
  }

  setEnabled(sfx: boolean, music: boolean): void {
    this.sfxOn = sfx;
    this.musicOn = music;
    if (this.sfxBus) this.sfxBus.gain.value = sfx ? 0.8 : 0;
    if (this.musicBus) this.musicBus.gain.value = music ? 0.55 : 0;
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') {
      if (ctx && ctx.state === 'suspended') void ctx.resume?.();
    }
    if (!ctx) return;
    const def = this.theme === 'none' ? null : THEMES[this.theme];
    if (!def) {
      this.nextTime = ctx.currentTime + 0.05;
      return;
    }
    const stepDur = 60 / def.bpm / 2;
    if (this.nextTime < ctx.currentTime - 0.5) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.18) {
      const i = this.step % def.lead.length;
      const lead = def.lead[i];
      const bass = def.bass[i % def.bass.length];
      if (lead !== null && lead !== undefined) {
        this.note(midiToHz(lead, LEAD_BASE), stepDur * 1.7, def.leadWave, def.leadGain, this.nextTime, this.musicBus);
      }
      if (bass !== null && bass !== undefined) {
        this.note(midiToHz(bass, BASS_BASE), stepDur * 1.9, def.bassWave, 0.2, this.nextTime, this.musicBus);
      }
      if (this.theme === 'dance' && i % 4 === 0) this.noise(0.05, 0.07, this.nextTime, this.musicBus, 1800);
      if (this.theme === 'festival' && i % 4 === 2) this.noise(0.04, 0.05, this.nextTime, this.musicBus, 5000);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  private note(freq: number, dur: number, wave: OscillatorType, gain: number, at: number, dest: AudioNode | null): void {
    const ctx = this.ctx;
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private noise(dur: number, gain: number, at: number, dest: AudioNode | null, cutoff = 3000): void {
    const ctx = this.ctx;
    if (!ctx || !dest) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(at);
  }

  sfx(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxOn) return;
    const t = ctx.currentTime + 0.01;
    const bus = this.sfxBus;
    switch (name) {
      case 'click':
        this.note(660, 0.07, 'triangle', 0.16, t, bus);
        break;
      case 'pop':
        this.note(520, 0.08, 'sine', 0.2, t, bus);
        this.note(780, 0.1, 'sine', 0.16, t + 0.06, bus);
        break;
      case 'coin':
        this.note(988, 0.09, 'square', 0.1, t, bus);
        this.note(1319, 0.16, 'square', 0.1, t + 0.08, bus);
        break;
      case 'good':
        [523, 659, 784, 1047].forEach((f, i) => this.note(f, 0.16, 'triangle', 0.16, t + i * 0.07, bus));
        break;
      case 'bad':
        [392, 330, 262].forEach((f, i) => this.note(f, 0.2, 'sawtooth', 0.09, t + i * 0.1, bus));
        break;
      case 'plant':
        this.note(300, 0.1, 'sine', 0.2, t, bus);
        this.note(450, 0.1, 'sine', 0.16, t + 0.07, bus);
        break;
      case 'water':
        this.noise(0.25, 0.14, t, bus, 1200);
        break;
      case 'catch':
        [440, 554, 659, 880].forEach((f, i) => this.note(f, 0.12, 'square', 0.09, t + i * 0.06, bus));
        break;
      case 'magic':
        [880, 1175, 1568, 1976].forEach((f, i) => this.note(f, 0.22, 'sine', 0.12, t + i * 0.05, bus));
        break;
    }
  }
}
