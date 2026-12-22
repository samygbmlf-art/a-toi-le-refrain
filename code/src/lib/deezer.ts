import type { Dz } from '../types';
import { audio } from './audio';
import { get, put, store } from './db';
export type Track = { id: number; title: string; artist: string; cover: string; preview: string; link: string };
/** Secondes à chanter selon le niveau. */
export const SECS = [3, 5, 7, 9, 12];
let n = 0;
function call(path: string): Promise<any> { // l'API publique de Deezer répond en JSONP, sans clé
  return new Promise((res, rej) => {
    const cb = '__dz' + ++n, s = document.createElement('script'), W = window as any; const end = () => { clearTimeout(to); W[cb] = () => {}; s.remove(); };
    const ko = () => { end(); rej(new Error(window.claude ? 'Deezer est bloqué dans l’aperçu Claude. Ouvrez le fichier A-toi-le-refrain.html, ou la version hébergée.' : 'Deezer ne répond pas. Vérifiez la connexion, puis réessayez.')); }, to = setTimeout(ko, 12000);
    W[cb] = (d: any) => { end(); d?.error ? rej(new Error(d.error.code === 800 ? 'Playlist introuvable ou privée.' : d.error.code === 4 ? 'Trop de demandes à Deezer. Patientez quelques secondes.' : 'Deezer a refusé la demande.')) : res(d); };
    s.onerror = ko; s.src = `https://api.deezer.com${path}${path.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`; document.head.appendChild(s);
  });
}
const https = (u: any) => (typeof u === 'string' && u.startsWith('https://') ? u : '');
const track = (t: any): Track => ({ id: +t.id, title: String(t.title_short || t.title || ''), artist: String(t.artist?.name || ''), cover: https(t.album?.cover_big) || https(t.album?.cover_medium), preview: https(t.preview), link: `https://www.deezer.com/track/${+t.id}` });
const list = (p: any): Dz => ({ id: String(p.id), title: String(p.title || 'Playlist'), cover: https(p.picture_medium), n: +p.nb_tracks || 0 });
export const parseLink = (v: string) => v.match(/playlist\/(\d+)/)?.[1] || v.trim().match(/^(\d{4,})$/)?.[1] || null;
export const search = async (q: string): Promise<Dz[]> => ((await call(`/search/playlist?q=${encodeURIComponent(q)}&limit=24`)).data || []).map(list).filter((x: Dz) => x.n >= 5);
const cache = new Map<string, Track[]>();
export async function playlist(id: string): Promise<{ info: Dz; tracks: Track[] }> {
  const [i, t] = await Promise.all([call('/playlist/' + id), cache.has(id) ? null : call(`/playlist/${id}/tracks?limit=1000`)]);
  if (t) { const seen = new Set<number>(); cache.set(id, (t.data || []).filter((x: any) => x.readable !== false && x.preview && x.artist).map(track).filter((x: Track) => !seen.has(x.id) && seen.add(x.id))); }
  const tracks = cache.get(id)!; if (tracks.length < 5) { cache.delete(id); throw new Error('Cette playlist a moins de cinq titres écoutables. Choisissez-en une autre.'); }
  return { info: { ...list(i), n: tracks.length }, tracks };
}
/** L'adresse d'un extrait expire : on la redemande juste avant de jouer. */
export const fresh = async (id: number) => track(await call('/track/' + id));
export const recents = async () => (await get<Dz[]>('kv', 'deezer').catch(() => null)) || [];
export const remember = async (p: Dz) => put('kv', 'deezer', [p, ...(await recents()).filter(x => x.id !== p.id)].slice(0, 8)).catch(console.error);

/** Lecteur d'extraits : flux direct, sans copie locale. */
class Clip {
  el: HTMLAudioElement | null = null; tk = 0; on = false;
  private vol() { return Math.min(1, store.get().settings.music); }
  async load(url: string) {
    const e = (this.el ??= new Audio()); e.preload = 'auto'; if (e.src === url && e.readyState >= 3) return; this.stop(0);
    await new Promise<void>((res, rej) => { const off = () => { clearTimeout(t); e.removeEventListener('canplay', ok); e.removeEventListener('error', ko); }, ok = () => { off(); res(); }, ko = () => { off(); rej(new Error('Extrait illisible')); }, t = setTimeout(ko, 12000); e.addEventListener('canplay', ok); e.addEventListener('error', ko); e.src = url; e.load(); });
  }
  /** À appeler dans un geste : iOS n'autorise ensuite la lecture que sur cet élément. */
  async bless() { const e = this.el; if (!e) return; e.muted = true; try { await e.play(); e.pause(); } catch {} e.muted = false; }
  async play(from: number) { const e = this.el!; this.tk++; e.volume = this.vol(); if (Math.abs(e.currentTime - from) > .05) { await new Promise<void>(r => { const f = () => { clearTimeout(t); e.removeEventListener('seeked', f); r(); }, t = setTimeout(f, 2500); e.addEventListener('seeked', f); e.currentTime = from; }); } await e.play(); this.on = audio.fake = true; }
  stop(fade = 60) { this.on = audio.fake = false; const e = this.el, k = ++this.tk; if (!e || e.paused) return; const v = e.volume, t0 = performance.now(); if (!fade) { e.pause(); return; } const f = () => { if (k !== this.tk) return; const p = (performance.now() - t0) / fade; if (p >= 1) { e.pause(); e.volume = v; } else { e.volume = v * (1 - p); setTimeout(f, 12); } }; f(); }
  get time() { return this.el?.currentTime || 0; }
  get dur() { const d = this.el?.duration || 0; return isFinite(d) && d > 5 ? d : 29.5; }
  get ended() { return !!this.el?.ended; }
}
export const clip = new Clip();
