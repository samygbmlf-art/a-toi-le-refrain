import type { Cut, CutDef, Line, Song, Word } from '../types';
import { pick, shuffle } from './util';
export const LEVELS = [
  { id: 1, name: 'Facile', n: 2, mult: 1 }, { id: 2, name: 'Normal', n: 4, mult: 1.5 }, { id: 3, name: 'Difficile', n: 6, mult: 2 },
  { id: 4, name: 'Expert', n: 10, mult: 3 }, { id: 5, name: 'Légende', n: 15, mult: 5 },
];
export const level = (l: number) => LEVELS[Math.min(5, Math.max(1, l)) - 1];
export const words = (s: Pick<Song, 'lines'>): Word[] => s.lines.flatMap(l => l.w);

/** Accents, majuscules, ponctuation, apostrophes, tirets et ligatures sont neutralisés. */
export const norm = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const lev = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1) return 2;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
};
const mute = (s: string) => (s.length > 3 ? s.replace(/(ent|es|s|x|t|d|e)$/, '') : s.replace(/[sx]$/, ''));
export const same = (a: string, b: string, souple = true) => a === b || (souple && a.length > 1 && b.length > 1 && (mute(a) === mute(b) || (a.length >= 5 && lev(a, b) <= 1)));

export type Mark = { word: string; ok: boolean; given: string };
/** Aligne la réponse sur les mots attendus : espaces en trop ou manquants, mots oubliés ou ajoutés. */
export function evaluate(expected: string[], answer: string, souple = true): Mark[] {
  const E = expected.map(norm), raw = answer.split(/\s+/).filter(x => norm(x)), A = raw.map(norm), n = E.length, m = A.length;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), B: any[][] = Array.from({ length: n + 1 }, () => []);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue;
    let best = -1, how: any = null; const t = (v: number, h: any) => { if (v > best + 1e-9) { best = v; how = h; } };
    for (const q of [1, 2, 3]) if (i >= 1 && j >= q && same(A.slice(j - q, j).join(''), E[i - 1], souple && q === 1)) t(D[i - 1][j - q] + 1, [1, q, 1]);
    for (const q of [2, 3]) if (j >= 1 && i >= q && E.slice(i - q, i).join('') === A[j - 1]) t(D[i - q][j - 1] + q, [q, 1, 1]);
    if (i && j) t(D[i - 1][j - 1], [1, 1, 0]);
    if (i) t(D[i - 1][j], [1, 0, 0]);
    if (j) t(D[i][j - 1], [0, 1, 0]);
    D[i][j] = best; B[i][j] = how;
  }
  const out: Mark[] = expected.map(word => ({ word, ok: false, given: '' }));
  let i = n, j = m;
  while (i || j) { const [a, b, ok] = B[i][j]; for (let q = 0; q < a; q++) { const o = out[i - 1 - q]; o.ok = !!ok; o.given = raw.slice(j - b, j).join(' '); } i -= a; j -= b; }
  return out;
}

/** Coupures possibles : toujours une fin de vers. Dans les titres intégrés, uniquement sur une reprise déjà entendue. */
export function candidates(s: Song, n: number): Cut[] {
  const out: Cut[] = []; let k = 0; const W = words(s), half = Math.floor(W.length * .4);
  const secStart = new Map<number, number>();
  s.lines.forEach(l => {
    if (!secStart.has(l.s)) secStart.set(l.s, k);
    const end = k + l.w.length, start = end - n, rep = s.sections[l.s]?.repeat;
    const first = s.custom ? Math.max(2, half) : secStart.get(l.s)! + 1;
    if ((rep || s.custom) && start >= first) out.push({ start, n, at: Math.max(0, W[start][0] - .05) });
    k = end;
  });
  return out;
}
export function cutsFor(s: Song, lvl: number): Cut[] {
  const W = words(s), d = (s.cuts || []).filter(c => c.level === lvl && c.start + c.n <= W.length && c.start > 0);
  if (d.length) return d.map((c: CutDef) => ({ start: c.start, n: c.n, at: c.at ?? Math.max(0, W[c.start][0] - .05) }));
  return candidates(s, level(lvl).n);
}
export const levelsOf = (s: Song) => LEVELS.filter(l => cutsFor(s, l.id).length).map(l => l.id);
export function pickCut(s: Song, lvl: number, avoid?: Cut): Cut {
  let c = cutsFor(s, lvl); for (let l = lvl - 1; !c.length && l > 0; l--) c = cutsFor(s, l);
  if (avoid) { const free = c.filter(x => x.start + x.n <= avoid.start || x.start >= avoid.start + avoid.n); if (free.length) c = free; }
  return pick(c);
}
/** Trois réponses complètes dont une seule est exacte. Les leurres remplacent des mots pleins, en priorité à la rime. */
const VIDES = new Set('les des une aux par sur sous dans avec pour sans pas plus que qui quoi dont est son sa ses mon ma mes ton ta tes nos vos leur nous vous ils elle elles mais puis car tout toute tous comme quand meme encore the and that this was were now what when with'.split(' '));
export function threeChoices(s: Song, cut: Cut, others: Song[] = [s]): string[] {
  const all = words(s).map(w => w[2]), ok = all.slice(cut.start, cut.start + cut.n), strip = (x: string) => x.replace(/[^\p{L}\p{N}'’-]/gu, ''), plein = (w: string) => norm(w).length > 2 && !VIDES.has(norm(w)) && !/['’]/.test(w), used = new Set(ok.map(norm));
  const ends = new Set<number>(); let k = 0; s.lines.forEach(l => { k += l.w.length; ends.add(k - 1 - cut.start); });
  const uniq = (a: string[]) => [...new Map(a.map(strip).filter(w => plein(w) && !used.has(norm(w))).map(w => [norm(w), w.toLowerCase()])).values()];
  const rimes = uniq([s, ...others.filter(x => x.lang === s.lang && x.id !== s.id)].flatMap(x => x.lines.map(l => l.w.at(-1)![2]))), corps = uniq(all);
  const idx = ok.map((_, i) => i).filter(i => plein(strip(ok[i])) || ends.has(i)), set = new Map([[ok.map(norm).join(' '), ok.map(strip).join(' ')]]);
  for (let t = 0; set.size < 3 && t < 300; t++) {
    const a = ok.map(strip), rim = shuffle(idx.filter(i => ends.has(i))), rest = shuffle(idx.filter(i => !ends.has(i))), n = Math.max(1, Math.round(ok.length / 5));
    for (const i of [...rim, ...rest].slice(0, n)) { const src = ends.has(i) ? rimes : corps.length > 3 ? corps : rimes, L = norm(ok[i]).length, near = src.filter(w => Math.abs(norm(w).length - L) <= 2 && norm(w).slice(-1) === norm(ok[i]).slice(-1)), mid = src.filter(w => Math.abs(norm(w).length - L) <= 2); const w = pick(near.length > 2 ? near : mid.length ? mid : src.length ? src : ['demain', 'toujours', 'jamais']); a[i] = /^\p{Lu}/u.test(a[i]) ? w[0].toUpperCase() + w.slice(1) : w; }
    const key = a.map(norm).join(' '); if (!evaluate(ok, a.join(' '), true).every(m => m.ok)) set.set(key, a.join(' '));
  }
  return shuffle([...set.values()]);
}
// ---------- import
const syl = (w: string) => Math.max(1, (norm(w).match(/[aeiouy]+/g) || []).length);
export function spread(ws: string[], a: number, b: number): Word[] {
  const L = ws.map(syl), tot = L.reduce((x, y) => x + y, 0), d = Math.max(.12 * ws.length, Math.min(b - a - .05, tot * .42)); let t = a;
  return ws.map((w, i) => { const e = t + d * L[i] / tot; const r: Word = [+t.toFixed(3), +e.toFixed(3), w]; t = e; return r; });
}
const ts = (m: string, s: string) => +m * 60 + parseFloat(s.replace(':', '.').replace(',', '.'));
export type Parsed = { lines: { t: number | null; words: { t: number | null; w: string }[] }[]; title?: string; artist?: string; timed: boolean };
export function parseLyrics(text: string): Parsed {
  const out: Parsed = { lines: [], timed: false }; let off = 0;
  for (let raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    raw = raw.trim(); if (!raw) continue;
    const meta = raw.match(/^\[(ti|ar|offset|al|by|re|ve|length|au|la|#)\s*:(.*)\]$/i);
    if (meta) { const v = meta[2].trim(), k = meta[1].toLowerCase(); if (k === 'ti') out.title = v; if (k === 'ar') out.artist = v; if (k === 'offset') off = (parseFloat(v) || 0) / 1000; continue; }
    const times: number[] = []; let m; const re = /^\[(\d{1,3}):(\d{1,2}(?:[.:,]\d{1,3})?)\]\s*/;
    while ((m = raw.match(re))) { times.push(Math.max(0, ts(m[1], m[2]) - off)); raw = raw.slice(m[0].length); }
    const ws: { t: number | null; w: string }[] = []; let cur: number | null = null;
    raw.split(/(<\d{1,3}:\d{1,2}(?:[.:,]\d{1,3})?>)/).forEach(p => {
      const q = p.match(/^<(\d{1,3}):(\d{1,2}(?:[.:,]\d{1,3})?)>$/); if (q) { cur = Math.max(0, ts(q[1], q[2]) - off); return; }
      p.trim().split(/\s+/).filter(Boolean).forEach((w, i) => {
        if (!norm(w) && ws.length) ws[ws.length - 1].w += '\u00a0' + w; else { ws.push({ t: i === 0 ? cur : null, w }); }
      });
    });
    const clean = ws.filter(x => norm(x.w)); if (!clean.length) continue;
    if (times.length) { out.timed = true; times.forEach(t => out.lines.push({ t, words: clean.map(x => ({ ...x })) })); } else out.lines.push({ t: null, words: clean });
  }
  if (out.timed) { out.lines = out.lines.filter(l => l.t !== null).sort((a, b) => a.t! - b.t!); }
  return out;
}
export function timeLines(p: Parsed['lines'], dur: number): Line[] {
  return p.map((l, i) => {
    const a = l.t ?? 0, next = p.slice(i + 1).find(x => x.t !== null)?.t ?? Math.min(dur, a + 6), tx = l.words.map(x => x.w);
    if (l.words.length > 1 && l.words.every(x => x.t !== null)) return { s: 0, w: l.words.map((x, j) => [x.t!, l.words[j + 1]?.t ?? Math.min(next, x.t! + .8), x.w] as Word) };
    return { s: 0, w: spread(tx, a, Math.max(a + .4, next)) };
  });
}
