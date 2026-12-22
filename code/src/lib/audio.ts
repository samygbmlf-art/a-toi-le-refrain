import type { Song } from '../types';
import { store } from './db';
const SFX = ['applaudissements', 'ovation', 'deception', 'salle', 'suspense', 'roulement', 'generique', 'victoire', 'juste', 'faux', 'coupure', 'tic', 'tac', 'clic', 'whoosh', 'buzzer', 'joker', 'badge', 'decompte', 'menu'] as const;
export type Sfx = (typeof SFX)[number];
export async function asset(path: string): Promise<ArrayBuffer> {
  const b = window.__ASSETS__?.[path];
  if (b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  const r = await fetch(path); if (!r.ok) throw new Error(`Fichier introuvable : ${path}`); return r.arrayBuffer();
}
class Engine {
  ctx: AudioContext | null = null; music!: GainNode; fx!: GainNode; amb!: GainNode; an!: AnalyserNode; duck!: GainNode;
  bank = new Map<string, AudioBuffer>(); raw = new Map<string, Promise<void>>(); songs = new Map<string, AudioBuffer>();
  src: AudioBufferSourceNode | null = null; srcG: GainNode | null = null; t0 = 0; from = 0; playing = false; song: Song | null = null; loops = new Map<string, { s: AudioBufferSourceNode; g: GainNode }>();
  bins = new Uint8Array(64); wanted: string | null = null; token = 0; fake = false;
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || (window as any).webkitAudioContext; if (!C) return;
    const c = (this.ctx = new C({ latencyHint: 'playback' } as any));
    this.an = c.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = .78; this.an.connect(c.destination);
    this.music = c.createGain(); this.fx = c.createGain(); this.amb = c.createGain(); this.duck = c.createGain();
    this.music.connect(this.an); this.fx.connect(this.an); this.amb.connect(this.duck); this.duck.connect(this.fx); this.volumes();
    const wake = () => { if (c.state !== 'running' && document.visibilityState === 'visible') c.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', wake); addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  }
  volumes() { if (!this.ctx) return; const s = store.get().settings, t = this.ctx.currentTime; this.music.gain.setTargetAtTime(s.music ** 1.6, t, .03); this.fx.gain.setTargetAtTime(s.sfx ** 1.6, t, .03); this.amb.gain.setTargetAtTime(s.ambiance ? 1 : 0, t, .1); }
  async unlock() { this.init(); try { await Promise.race([this.ctx?.resume(), new Promise(r => setTimeout(r, 800))]); } catch {} }
  preload(names: readonly string[] = SFX) { return Promise.all(names.map(n => this.need(n))); }
  need(n: string) {
    let p = this.raw.get(n);
    if (!p) { p = (async () => { this.init(); if (!this.ctx) return; const b = await asset(`sfx/${n}.mp3`); this.bank.set(n, await this.ctx.decodeAudioData(b)); })().catch(e => { this.raw.delete(n); console.warn(n, e); }); this.raw.set(n, p); }
    return p;
  }
  sfx(n: Sfx, g = 1) {
    const c = this.ctx, b = this.bank.get(n); if (!c) return; if (!b) { this.need(n); return; }
    const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; k.gain.value = g; s.connect(k); k.connect(this.fx); s.start();
  }
  /** Boucles d'ambiance, une seule à la fois par nom, avec fondu. */
  async loop(n: Sfx, g = .5, fade = .8) {
    if (!this.ctx) return; await this.need(n); const b = this.bank.get(n); if (!b || !this.ctx) return;
    const t = this.ctx.currentTime, e = this.loops.get(n); if (e) { e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(g, t, fade / 3); return; }
    const s = this.ctx.createBufferSource(), k = this.ctx.createGain(); s.buffer = b; s.loop = true;
    if (b.duration > 2) { s.loopStart = .026; s.loopEnd = b.duration - .01; } // marge de l'encodeur MP3
    k.gain.value = 0; k.gain.setTargetAtTime(g, t, fade / 3); s.connect(k); k.connect(n === 'suspense' ? this.fx : this.amb); s.start(); this.loops.set(n, { s, g: k });
  }
  unloop(n: Sfx, fade = .5) { const e = this.loops.get(n); if (!e || !this.ctx) return; this.loops.delete(n); const t = this.ctx.currentTime; e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t, fade / 4); e.s.stop(t + fade * 1.5); }
  /** Décor sonore de l'écran courant. */
  async scene(name: 'menu' | 'salle' | 'suspense' | null) {
    this.wanted = name; if (!this.ctx) return;
    const want: Record<string, number> = name === 'menu' ? { menu: .55, salle: .16 } : name === 'salle' ? { salle: .3 } : name === 'suspense' ? { suspense: .8 } : {};
    for (const k of [...this.loops.keys()]) if (!(k in want)) this.unloop(k as Sfx, .7);
    for (const k in want) { await this.need(k); if (this.wanted !== name) return; this.loop(k as Sfx, want[k]); }
  }
  async load(s: Song): Promise<AudioBuffer> {
    const h = this.songs.get(s.id); if (h) { this.songs.delete(s.id); this.songs.set(s.id, h); return h; }
    this.init(); if (!this.ctx) throw new Error('Le son n’est pas disponible sur ce navigateur.');
    const raw = s.audio ? await s.audio.arrayBuffer() : await asset(`audio/${s.id}.mp3`);
    const b = await this.ctx.decodeAudioData(raw); this.songs.set(s.id, b); while (this.songs.size > 2) this.songs.delete(this.songs.keys().next().value!);
    return b;
  }
  async play(s: Song, from = 0, fadeIn = .03) {
    const tk = ++this.token; const b = await this.load(s); if (tk !== this.token) return; await this.unlock(); if (tk !== this.token) return;
    this.halt(.02); const c = this.ctx!; const n = c.createBufferSource(), g = c.createGain(); n.buffer = b; n.connect(g); g.connect(this.music);
    const at = c.currentTime + .04; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fadeIn); n.start(at, Math.max(0, from));
    this.src = n; this.srcG = g; this.t0 = at; this.from = from; this.playing = true; this.song = s;
    n.onended = () => { if (this.src === n) { this.from = b.duration; this.playing = false; this.src = null; } };
  }
  private halt(fade: number) { const { src, srcG, ctx } = this; if (src && srcG && ctx) { const t = ctx.currentTime; srcG.gain.cancelScheduledValues(t); srcG.gain.setValueAtTime(srcG.gain.value, t); srcG.gain.linearRampToValueAtTime(0, t + fade); src.onended = null; try { src.stop(t + fade + .02); } catch {} } this.src = null; }
  stop(fade = .06) { this.token++; if (this.playing) this.from = this.rawTime(); this.playing = false; this.halt(fade); }
  rawTime() { return this.playing && this.ctx ? Math.max(this.from, this.from + this.ctx.currentTime - this.t0) : this.from; }
  /** Temps entendu : latence de sortie et réglage manuel compris. */
  time() { const c: any = this.ctx; const lat = this.playing ? Math.min(.4, c?.outputLatency || c?.baseLatency || 0) : 0; return this.rawTime() - lat - store.get().settings.offset / 1000; }
  spectrum() { if (this.fake) { const t = performance.now() / 1000; for (let i = 0; i < 64; i++) this.bins[i] = 150 * Math.max(.12, 1 - i / 60) * (.55 + .45 * Math.abs(Math.sin(t * 6.5 + i * .9) * Math.sin(t * 2.3 + i * 1.7))); return this.bins; } if (this.ctx) this.an.getByteFrequencyData(this.bins); return this.bins; }
}
export const audio = new Engine();
