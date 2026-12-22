import type { Cut, Format, Game, JokerId, Member, Mode, Rec, Side, Song, Turn, TurnResult } from '../types';
import { store } from './db';
import { allSongs, songById } from './songs';
import { level, levelsOf, pickCut } from './lyrics';
import { pick, shuffle, uid } from './util';
export const COLORS = ['#ff3da5', '#35e0ff', '#ffc94a', '#8dff7a', '#ff8a3d', '#b48bff', '#ff5a5f', '#f4f1ff'];
export const VENUES = ['Le café-concert', 'Le cabaret', 'Le théâtre', 'Le Zénith', 'Le stade', 'La grande finale'];
export const JOKERS: { id: JokerId; name: string; desc: string }[] = [
  { id: 'lettres', name: 'Initiales', desc: 'Révèle la première lettre de chaque mot' },
  { id: 'mot', name: 'Mot offert', desc: 'Dévoile un mot au hasard' },
  { id: 'trois', name: 'Trois réponses', desc: 'Propose trois réponses, dont une seule exacte' },
  { id: 'replay', name: 'Réécoute', desc: 'Rejoue les secondes avant la coupure' },
  { id: 'aide', name: 'Aide des autres', desc: 'Met le chrono en pause et laisse les autres proposer' },
];
export const CHALLENGES = ['Chantez en duo avec votre voisin de gauche', 'Chantez debout, une main sur le cœur', 'Chantez comme un opéra', 'Chantez en chuchotant', 'Chantez avec un micro imaginaire et une chorégraphie', 'Chantez avec la voix la plus grave possible', 'Chantez avec un sourire figé jusqu’au bout', 'Chantez en regardant quelqu’un droit dans les yeux', 'Chantez comme si vous étiez au stade', 'Chantez pendant que toute la salle fait les chœurs', 'Chantez comme un présentateur météo', 'Chantez en faisant tourner une serviette'];
export const newSide = (id: number, name: string, members: Member[]): Side => ({ id, name, members, color: COLORS[id % 8], score: 0, streak: 0, best: 0, correct: 0, total: 0, perfects: 0, time: 0, jokers: { lettres: true, mot: true, trois: true, replay: true, aide: true } });

/** Nombre pair : méthode du cercle, un duel chacun par manche. Nombre impair : anneaux de voisins, deux duels chacun, personne n'est oublié. */
export function pairings(n: number, rounds: number): [number, number][][] {
  if (n % 2) return Array.from({ length: Math.ceil(rounds / 2) }, (_, r) => { const d = 1 + (r % ((n - 1) / 2)); return Array.from({ length: n }, (_, i) => (r % 2 ? [(i + d) % n, i] : [i, (i + d) % n]) as [number, number]); });
  const ids = [...Array(n).keys()], out: [number, number][][] = [];
  for (let r = 0; r < rounds; r++) { const k = r % (n - 1), rot = [0, ...ids.slice(1).map((_, i) => ids[1 + ((i + k) % (n - 1))])]; out.push(Array.from({ length: n / 2 }, (_, i) => (r % 2 ? [rot[n - 1 - i], rot[i]] : [rot[i], rot[n - 1 - i]]) as [number, number])); }
  return out;
}
export function createGame(o: { mode: Mode; format?: Format; teams?: boolean; sides: { name: string; members: Member[] }[]; rounds?: number; level?: number | 'auto'; finale?: boolean; dz?: Game['dz'] }): Game {
  const lv = o.level ?? 'auto', format = o.format || 'tour', R = o.rounds || 3, sides = o.sides.map((s, i) => newSide(i, s.name, s.members)), turns: Turn[] = [];
  const L = (r: number, max = 4) => (lv === 'auto' ? Math.min(max, r + 1) : lv);
  if (o.mode === 'solo') for (let r = 0; r < 5; r++) turns.push({ kind: 'tour', side: 0, member: 0, level: L(r, 5), round: r });
  else if (o.mode === 'rapide') for (let r = 0; r < 3; r++) turns.push({ kind: 'tour', side: 0, member: 0, level: L(r), round: r });
  else if (format === 'duel') { const c = sides.map(() => 0); pairings(sides.length, R).forEach((ps, r) => ps.forEach((p, i) => p.forEach((s, k) => turns.push({ kind: 'duel', side: s, member: c[s]++ % sides[s].members.length, level: L(r), round: r, duel: `${r}-${i}`, second: k === 1 })))); }
  else if (format === 'buzzer') for (let r = 0; r < R; r++) for (let k = 0; k < 2; k++) turns.push({ kind: 'buzzer', side: -1, member: 0, level: L(r, 3), round: r });
  else { const defis = shuffle(CHALLENGES); let q = 0; const big = Math.max(...sides.map(s => s.members.length)); for (let r = 0; r < R; r++) for (let k = 0; k < big; k++) { const z = r * big + k, order = sides.map((_, i) => sides[(i + z) % sides.length]); for (const s of order) turns.push({ kind: 'tour', side: s.id, member: z % s.members.length, level: L(r, o.mode === 'soiree' ? 3 : 4), round: r, ...(o.mode === 'soiree' ? { challenge: defis[q++ % defis.length] } : {}) }); } }
  return { id: uid(), mode: o.mode, format, teams: !!o.teams, sides, turns, idx: 0, rounds: R, lives: 3, level: lv, used: [], started: Date.now(), tiebreaks: 0, finale: o.finale !== false, venue: 0, ...(o.dz ? { dz: o.dz } : {}) };
}
export const ranked = (g: Game) => [...g.sides].sort((a, b) => b.score - a.score || a.id - b.id);
export const withRanks = (g: Game) => { const r = ranked(g); return r.map(s => ({ side: s, rank: 1 + r.filter(x => x.score > s.score).length })); };
export const solo = (g: Game) => g.sides.length === 1;

export const streakMult = (s: number) => 1 + Math.min(4, s) * .5; // ×1 → ×3
export function points(o: { correct: number; total: number; lvl: number; streak: number; jokers: number; finale: boolean; left: number; timer: number }) {
  const perfect = o.correct === o.total, base = o.correct * 100 * level(o.lvl).mult, bonus = perfect ? 250 * level(o.lvl).mult : 0, quick = perfect && o.timer ? Math.round(200 * Math.max(0, o.left / o.timer)) : 0;
  const mult = perfect ? streakMult(o.streak) : 1; return Math.round(((base + bonus) * mult * Math.max(.4, 1 - .15 * o.jokers) + quick) * (o.finale ? 2 : 1) / 10) * 10;
}
export function songPool(g: Game, lvl: number) { const ok = allSongs().filter(s => levelsOf(s).some(l => l >= Math.min(lvl, 5)) || (s.custom && levelsOf(s).length > 0)); const free = ok.filter(s => !g.used.includes(s.id)); return free.length ? free : ok; }
/** Une finale à la même chanson n'est possible que si les deux coupures ne se recouvrent pas. */
export function secondSong(g: Game, first: Song, c1: Cut, lvl: number): { song: Song; cut: Cut } {
  const c = pickCut(first, lvl, c1); if (c.start + c.n <= c1.start || c.start >= c1.start + c1.n) return { song: first, cut: c };
  const pool = songPool(g, lvl).filter(s => s.id !== first.id), same = pool.filter(s => s.cat === first.cat), s = pick(same.length ? same : pool.length ? pool : [first]); return { song: s, cut: pickCut(s, lvl, s.id === first.id ? c1 : undefined) };
}
/** Applique le résultat d'une manche ; renvoie une nouvelle partie. */
export function applyResult(g: Game, r: TurnResult): Game {
  const n: Game = structuredClone(g), t = n.turns[n.idx]; t.done = r;
  if (r.side >= 0) { const s = n.sides[r.side]; s.score = Math.max(0, s.score + r.points); s.correct += r.correct; s.total += r.total; s.time += r.ms; if (r.perfect) { s.streak++; s.perfects++; s.best = Math.max(s.best, s.streak); } else s.streak = 0; }
  if (solo(n) && n.mode === 'solo' && t.kind === 'tour' && r.correct / r.total < .5) { n.lives--; if (n.lives > 0) n.turns.splice(n.idx + 1, 0, { kind: 'tour', side: 0, member: 0, level: t.level, round: t.round }); }
  if (t.duel && t.second && t.kind === 'duel') { // prime au vainqueur du duel
    const a = n.turns[n.idx - 1].done!, w = a.correct / a.total === r.correct / r.total ? (a.perfect && r.perfect ? (a.ms <= r.ms ? a : r) : null) : a.correct / a.total > r.correct / r.total ? a : r;
    if (w) { const b = Math.round(500 * level(t.level).mult); n.sides[w.side].score += b; w.bonus = b; if (w === a) n.turns[n.idx - 1].done = { ...a }; else t.done = { ...r, bonus: b }; }
  }
  return n;
}
/** Passe à la suite : manche suivante, départage, finale ou fin de partie. */
export function advance(g: Game): Game {
  const n: Game = structuredClone(g); n.venue = Math.min(5, n.idx + 1); n.idx++;
  if (solo(n) && n.lives <= 0) { n.over = true; return n; }
  if (n.idx < n.turns.length) { n.venue = solo(n) ? (n.turns[n.idx].kind === 'finale' ? 5 : n.turns[n.idx].round) : Math.min(4, n.turns[n.idx].round + 1); return n; }
  const hadFinal = n.turns.some(t => t.kind === 'finale'), lvF = n.level === 'auto' ? (solo(n) ? (n.mode === 'solo' ? 5 : 4) : Math.min(5, Math.max(...n.turns.map(t => t.level)) + 1)) : Math.min(5, (n.level as number) + 1);
  const r = ranked(n);
  if (!hadFinal && n.finale && n.mode !== 'soiree') {
    n.venue = 5;
    if (solo(n)) n.turns.push({ kind: 'finale', side: 0, member: 0, level: lvF, round: 5 });
    else { // égalité à la 2e place : on départage avant la finale
      const cut = r[1].score, tied = r.filter(s => s.score === cut); if (r.length > 2 && r[2].score === cut && n.tiebreaks < 3) { n.tiebreaks++; n.turns.push({ kind: 'departage', side: -1, member: 0, level: 2, round: 5, among: tied.map(s => s.id) }); return n; }
      [r[1], r[0]].forEach((s, k) => n.turns.push({ kind: 'finale', side: s.id, member: s.perfects % s.members.length, level: lvF, round: 5, duel: 'F', second: k === 1 }));
    }
    return n;
  }
  if (!solo(n)) { const tied = r.filter(s => s.score === r[0].score); if (tied.length > 1 && n.tiebreaks < 6) { n.tiebreaks++; n.turns.push({ kind: 'departage', side: -1, member: 0, level: 2, round: 5, among: tied.map(s => s.id) }); return n; } }
  n.over = true; return n;
}
export const turnMember = (g: Game, t: Turn, side = t.side): Member => { const s = g.sides[side]; return s.members[t.side < 0 ? 0 : t.member % s.members.length]; };
export function record(g: Game, t: Turn, r: TurnResult, song: Pick<Song, 'id' | 'title' | 'cat'>) {
  if (r.side < 0) return; const m = turnMember(g, t, r.side);
  const x: Rec = { id: uid(), date: Date.now(), game: g.id, mode: g.mode, kind: t.kind, player: g.teams && t.side < 0 ? g.sides[r.side].name : m.name, avatar: m.avatar, song: song.id, title: song.title, cat: song.cat, level: t.level, correct: r.correct, total: r.total, perfect: r.perfect, points: r.points, jokers: r.jokers };
  store.rec(x);
}
export function finish(g: Game, completed = true) {
  store.game({ id: g.id, date: Date.now(), mode: g.mode, format: g.format, teams: g.teams, completed, ...(g.dz ? { dz: g.dz.title } : {}), results: withRanks(g).map(({ side: s, rank }) => ({ name: s.name, avatar: s.members[0].avatar, color: s.color, score: s.score, rank, members: s.members })) });
  store.current(null);
}
export { songById };
