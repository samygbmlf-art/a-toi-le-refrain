import type { GameRec, Rec } from '../types';
import { store } from './db';
import { BUILTIN, CATS } from './songs';
export const BADGES: { id: string; name: string; desc: string; test: (r: Rec[], g: GameRec[], me: string) => boolean }[] = [
  { id: 'premiere', name: 'Première scène', desc: 'Terminer une première manche', test: r => r.length >= 1 },
  { id: 'sansfaute', name: 'Sans fausse note', desc: 'Retrouver tous les mots d’une manche', test: r => r.some(x => x.perfect) },
  { id: 'serie3', name: 'Triplé', desc: 'Trois sans-faute de suite', test: r => run(r) >= 3 },
  { id: 'serie5', name: 'Intouchable', desc: 'Cinq sans-faute de suite', test: r => run(r) >= 5 },
  { id: 'expert', name: 'Mémoire vive', desc: 'Un sans-faute au niveau Expert', test: r => r.some(x => x.perfect && x.level === 4) },
  { id: 'legende', name: 'Légende vivante', desc: 'Un sans-faute au niveau Légende', test: r => r.some(x => x.perfect && x.level === 5) },
  { id: 'nature', name: 'Au naturel', desc: 'Dix sans-faute sans joker', test: r => r.filter(x => x.perfect && !x.jokers).length >= 10 },
  { id: 'finale', name: 'Finaliste', desc: 'Disputer une grande finale', test: r => r.some(x => x.kind === 'finale') },
  { id: 'finaleor', name: 'Le grand soir', desc: 'Réussir une grande finale sans faute', test: r => r.some(x => x.kind === 'finale' && x.perfect) },
  { id: 'victoire', name: 'Tête d’affiche', desc: 'Remporter une partie à plusieurs', test: (_, g, me) => g.some(x => x.completed && x.results.length > 1 && x.results.some(q => q.rank === 1 && q.members.some(m => m.name === me))) },
  { id: 'buzzer', name: 'Main leste', desc: 'Gagner cinq manches au buzzer', test: r => r.filter(x => (x.kind === 'buzzer' || x.kind === 'departage') && x.perfect).length >= 5 },
  { id: 'eclectique', name: 'Toutes les radios', desc: 'Chanter dans les dix catégories', test: r => CATS.every(c => r.some(x => x.cat === c.id)) },
  { id: 'repertoire', name: 'Répertoire complet', desc: `Chanter les ${BUILTIN.length} titres intégrés`, test: r => BUILTIN.every(s => r.some(x => x.song === s.id)) },
  { id: 'cinquante', name: 'Vingt tours de chant', desc: 'Jouer vingt manches', test: r => r.length >= 20 },
  { id: 'cagnotte', name: 'Disque d’or', desc: 'Cumuler 50 000 points', test: r => r.reduce((a, x) => a + x.points, 0) >= 50000 },
  { id: 'atelier', name: 'Directeur artistique', desc: 'Jouer une chanson que vous avez importée', test: r => r.some(x => x.song.startsWith('u-')) },
];
export function run(r: Rec[]) { let b = 0, c = 0; [...r].sort((a, b) => a.date - b.date).forEach(x => { c = x.perfect ? c + 1 : 0; b = Math.max(b, c); }); return b; }
export function checkBadges(names: string[]) {
  const { recs, games, badges } = store.get(), out: { id: string; name: string; player: string }[] = [];
  for (const p of new Set(names)) { const r = recs.filter(x => x.player === p); for (const b of BADGES) if (!badges.some(x => x.id === b.id && x.player === p) && b.test(r, games, p)) { store.badge({ id: b.id, player: p, date: Date.now() }); out.push({ id: b.id, name: b.name, player: p }); } }
  return out;
}
export function playerStats(p: string, recs: Rec[]) {
  const r = recs.filter(x => x.player === p), t = r.reduce((a, x) => a + x.total, 0), c = r.reduce((a, x) => a + x.correct, 0), by = new Map<string, number>(); r.forEach(x => by.set(x.game, (by.get(x.game) || 0) + x.points));
  return { name: p, avatar: r.at(-1)?.avatar ?? 0, rounds: r.length, points: r.reduce((a, x) => a + x.points, 0), best: Math.max(0, ...by.values()), rate: t ? c / t : 0, songs: new Set(r.map(x => x.song)).size, perfects: r.filter(x => x.perfect).length, streak: run(r), words: c, recs: r };
}
export const players = (recs: Rec[]) => [...new Set(recs.map(r => r.player))].map(p => playerStats(p, recs)).sort((a, b) => b.points - a.points);
