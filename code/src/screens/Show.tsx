import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LuCheck, LuDoorOpen, LuFlag, LuHeart, LuKeyboard, LuLock, LuMic, LuPause, LuPencil, LuPlay, LuRotateCcw, LuSkipForward, LuSparkles, LuUsers, LuX, LuMegaphone, LuType, LuGift, LuListChecks, LuRewind, LuLifeBuoy, LuDices } from 'react-icons/lu';
import type { Cut, Game, JokerId, Song, Turn, TurnResult } from '../types';
import { store } from '../lib/db';
import { audio } from '../lib/audio';
import { BUILTIN, CATS, cat, songById } from '../lib/songs';
import { advance, applyResult, finish, JOKERS, points, record, secondSong, solo, songPool, streakMult, turnMember, VENUES } from '../lib/game';
import { evaluate, level, levelsOf, norm, pickCut, threeChoices, words, type Mark } from '../lib/lyrics';
import { checkBadges } from '../lib/stats';
import { listen, speechAvailable, type Listen } from '../lib/speech';
import { clamp, nf, pick, pl, shuffle } from '../lib/util';
import { Btn, FullBtn, Ico, Modal, Seg, toast, useStore } from '../ui/kit';
import { Avatar } from '../ui/Avatar';
import { Karaoke } from '../ui/Karaoke';
import { stage } from '../ui/Stage';
import { Podium } from './Podium';

type Phase = 'cat' | 'song' | 'intro' | 'sing' | 'cut' | 'buzz' | 'answer' | 'suspense' | 'reveal' | 'resume' | 'result' | 'podium' | 'integral';
type Method = 'clavier' | 'micro' | 'anim';
const JI: Record<JokerId, any> = { lettres: LuType, mot: LuGift, trois: LuListChecks, replay: LuRewind, aide: LuLifeBuoy };
const kindName = (g: Game, t: Turn) => t.kind === 'finale' ? 'Grande finale' : t.kind === 'departage' ? 'Départage' : g.mode === 'entrainement' ? 'Entraînement' : t.kind === 'duel' ? `Duel ${t.round + 1}` : t.kind === 'buzzer' ? `Buzzer, manche ${t.round + 1}` : `Manche ${t.round + 1}`;

export function Show({ initial, quit, replay }: { initial: Game; quit: () => void; replay: (g: Game) => void }) {
  const train = initial.mode === 'entrainement', set = useStore(d => d.settings);
  const [g, setG] = useState<Game>(initial), t = g.turns[Math.min(g.idx, g.turns.length - 1)];
  const [phase, setPhase] = useState<Phase>(initial.over ? 'podium' : 'cat'), [catId, setCat] = useState<string | null>(null), [song, setSong] = useState<Song | null>(null), [cut, setCut] = useState<Cut | null>(null);
  const [slots, setSlots] = useState<string[]>([]), [fixed, setFixed] = useState<boolean[]>([]), [hint, setHint] = useState(false), [choices, setChoices] = useState<string[] | null>(null), [locked, setLocked] = useState(false);
  const [method, setMethod] = useState<Method>(initial.mode === 'soiree' ? 'anim' : 'clavier'), [host, setHost] = useState<boolean[]>([]), [used, setUsed] = useState(0), [left, setLeft] = useState(0), [paused, setPaused] = useState(false), [aide, setAide] = useState(false), [replaying, setReplaying] = useState(false);
  const [marks, setMarks] = useState<Mark[] | null>(null), [shown, setShown] = useState(0), [res, setRes] = useState<TurnResult | null>(null), [side, setSide] = useState(0), [out, setOut] = useState<number[]>([]), [count, setCount] = useState(0), [menu, setMenu] = useState(false), [err, setErr] = useState<string | null>(null), [loading, setLoading] = useState(false), [nextG, setNext] = useState<Game | null>(null);
  const [trainJ, setTrainJ] = useState<Record<string, boolean>>({}), partial = useRef<{ side: number; n: number; ms: number }[]>([]), t0 = useRef(0), alive = useRef(true), busy = useRef(false), timers = useRef<any[]>([]);
  const later = (f: () => void, ms: number) => { const id = setTimeout(() => alive.current && f(), ms); timers.current.push(id); return id; };
  const W = useMemo(() => (song ? words(song).map(w => w[2]) : []), [song]), expected = useMemo(() => (cut ? W.slice(cut.start, cut.start + cut.n) : []), [W, cut]);
  const lvl = level(t.level), base = train || g.mode === 'soiree' ? 0 : Math.round(set.timer * [1, 1, 1.25, 1.75, 2.25][t.level - 1]);
  const S = g.sides[side] || g.sides[0], me = turnMember(g, t, t.side < 0 ? side : t.side), collective = t.kind === 'buzzer' || t.kind === 'departage';
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); audio.stop(.15); audio.scene(null); }; }, []);

  const save = (n: Game) => { setG(n); if (!train) store.current(n); };
  const clearRound = () => { setSlots([]); setFixed([]); setHint(false); setChoices(null); setLocked(false); setHost([]); setUsed(0); setMarks(null); setShown(0); setRes(null); setOut([]); setPaused(false); setAide(false); setCount(0); partial.current = []; busy.current = false; setErr(null); };
  const arm = (s: Song, c: Cut | null) => { setSong(s); setCut(c); if (c) { setSlots(Array(c.n).fill('')); setFixed(Array(c.n).fill(false)); setHost(Array(c.n).fill(false)); } };
  /** Entrée dans une manche : reprend le titre déjà choisi, tire au sort, ou laisse choisir. */
  const enter = useCallback((G: Game) => {
    clearRound(); store.current(G); const T = G.turns[G.idx]; setSide(T.side < 0 ? 0 : T.side); setCat(null); audio.stop(.3); audio.scene('salle'); stage.set(T.kind === 'finale' ? 'finale' : 'loge', { tint: null, venue: G.venue });
    const s = songById(T.songId);
    if (s && T.cut) { arm(s, T.cut); setPhase('intro'); return; }
    if (T.side < 0 || G.mode === 'soiree') { const p = pick(songPool(G, T.level)); choose(p, G); return; }
    setSong(null); setCut(null); setPhase('cat');
  }, []);
  const choose = (s: Song, G: Game = g) => {
    const n: Game = structuredClone(G), T = n.turns[n.idx]; T.songId = s.id; T.cut = pickCut(s, T.level); if (!n.used.includes(s.id)) n.used.push(s.id);
    save(n); arm(s, T.cut!); setPhase('intro'); audio.sfx('whoosh');
  };
  useEffect(() => { if (initial.over) return; if (train) { const s = songById(t.songId)!; arm(s, t.cut || null); setPhase('intro'); stage.set('loge'); audio.scene('salle'); } else enter(initial); }, []);
  useEffect(() => { if (phase === 'intro' && song) { stage.set(t.kind === 'finale' ? 'finale' : 'loge', { tint: cat(song.cat).c, venue: g.venue }); audio.load(song).catch(() => {}); } }, [phase, song]);

  // ---------- musique
  const start = async () => {
    if (!song || busy.current) return; busy.current = true; setErr(null); setLoading(true);
    try { await audio.load(song); } catch (e: any) { busy.current = false; setLoading(false); setErr('Impossible de lire cette piste audio. Vérifiez la connexion, ou choisissez un autre titre.'); return; }
    if (!alive.current) return; setLoading(false); audio.scene(null); stage.set('coupure'); [3, 2, 1].forEach((n, i) => later(() => { setCount(n); audio.sfx('decompte', .8); }, i * 850));
    later(async () => { setCount(0); busy.current = false; setPhase(cut ? 'sing' : 'integral'); stage.set(t.kind === 'finale' ? 'finale' : 'chant', { tint: cat(song.cat).c }); stage.hit(.8); await audio.play(song, 0); }, 2550);
  };
  useEffect(() => {
    if (phase !== 'sing' || !song || !cut) return; let id = 0, done = false;
    const f = () => { id = requestAnimationFrame(f); if (!done && audio.playing && audio.rawTime() >= cut.at) { done = true; doCut(); } }; f();
    const iv = setInterval(() => { if (!done && audio.playing && audio.rawTime() >= cut.at) { done = true; doCut(); } }, 60); return () => { cancelAnimationFrame(id); clearInterval(iv); };
  }, [phase, song, cut]);
  const doCut = () => { audio.stop(.05); audio.sfx('coupure'); stage.set('coupure'); stage.hit(.9); setPhase('cut'); later(() => { if (collective) { setPhase('buzz'); stage.set('suspense'); setLeft(20); } else openAnswer(); }, 1250); };
  const openAnswer = (sd?: number) => { if (sd !== undefined) setSide(sd); setPhase('answer'); stage.set('reponse'); t0.current = performance.now(); setLeft(sd !== undefined ? Math.min(base || 30, 30) : base); audio.scene('salle'); };
  const skip = () => { if (!song || !cut) return; let k = 0, li = 0; song.lines.some((l, i) => { if (k + l.w.length > cut.start) { li = i; return true; } k += l.w.length; return false; }); const at = Math.max(0, song.lines[Math.max(0, li - 2)].w[0][0] - .6); if (at > audio.rawTime()) audio.play(song, at, .15); };
  const nearCut = () => { if (!song || !cut) return true; let k = 0, li = 0; song.lines.some((l, i) => { if (k + l.w.length > cut.start) { li = i; return true; } k += l.w.length; return false; }); return audio.rawTime() > song.lines[Math.max(0, li - 2)].w[0][0] - 1; };

  // ---------- chrono
  useEffect(() => {
    if (!(phase === 'answer' || phase === 'buzz') || paused || aide || replaying || menu || !left) return;
    const id = setTimeout(() => { const n = left - 1; if (n <= 5 && n > 0) audio.sfx('tac'); else if (n <= 10 && n > 0) audio.sfx('tic'); if (n <= 0) { if (phase === 'buzz') settle(-1); else { toast('Temps écoulé'); validate(); } } setLeft(n); }, 1000); return () => clearTimeout(id);
  }, [phase, left, paused, aide, replaying, menu]);

  // ---------- réponse
  const answerText = slots.join(' ');
  const fill = (from: number, parts: string[]) => {
    const n = [...slots]; let i = from; const q = [...parts]; while (q.length) { while (i < n.length && fixed[i]) i++; if (i >= n.length) break; const lastFree = !fixed.slice(i + 1).some(f => !f) ; n[i] = lastFree ? q.splice(0).join(' ') : q.shift()!; i++; } setSlots(n); return i;
  };
  const setAll = (text: string) => { const parts = text.split(/\s+/).filter(x => norm(x)), n = slots.map((s, i) => (fixed[i] ? s : '')); let i = 0; // les mots dévoilés restent en place
    const need = parts.length >= n.length; parts.forEach((p, k) => { while (i < n.length && fixed[i] && !need) i++; if (i < n.length) { if (!fixed[i]) n[i] = k >= n.length ? n[i] + ' ' + p : p; i++; } else for (let z = n.length - 1; z >= 0; z--) if (!fixed[z]) { n[z] += ' ' + p; break; } }); setSlots(n); };
  const evalNow = (): Mark[] => method === 'anim' ? expected.map((word, i) => ({ word, ok: host[i] || fixed[i], given: '' })) : evaluate(expected, answerText, set.tolerance === 'souple');
  const validate = () => {
    if (busy.current || !song || !cut) return; busy.current = true; const mk = evalNow(), ms = performance.now() - t0.current; audio.stop(.1); setAide(false);
    setPhase('suspense'); stage.set('suspense'); audio.scene('suspense'); later(() => { audio.scene(null); audio.sfx('roulement'); }, 1700);
    later(() => { busy.current = false; const c = mk.filter(m => m.ok).length;
      if (collective && c < mk.length) { // main perdue : les autres peuvent encore buzzer
        partial.current.push({ side, n: c, ms }); const o = [...out, side]; setOut(o); audio.sfx('faux'); const rest = (t.among || g.sides.map(s => s.id)).filter(i => !o.includes(i)); toast(`${S.name} : ${pl(c, 'mot juste', 'mots justes')} sur ${mk.length}`); setSlots(Array(cut.n).fill('')); setFixed(Array(cut.n).fill(false)); setHost(Array(cut.n).fill(false)); setHint(false); setChoices(null); setLocked(false); setUsed(0);
        if (rest.length) { setPhase('buzz'); stage.set('suspense'); setLeft(20); } else settle(-1); return; }
      reveal(mk, { side: t.side < 0 ? side : t.side, ms }); }, 3900);
  };
  const settle = (_: number) => { // personne n'a tout trouvé
    const mk = expected.map(word => ({ word, ok: false, given: '' })); const p = [...partial.current].sort((a, b) => b.n - a.n), w = t.kind === 'departage' && p[0]?.n && (!p[1] || p[1].n < p[0].n) ? p[0] : null; reveal(mk, { side: w ? w.side : -1, ms: w?.ms || 0, n: w?.n });
  };
  const abandon = () => { if (!song || busy.current) return; setMenu(false); if (collective) { partial.current.push({ side, n: 0, ms: 0 }); const o = [...out, side]; setOut(o); audio.sfx('faux'); const rest = (t.among || g.sides.map(s => s.id)).filter(i => !o.includes(i)); setSlots(Array(cut!.n).fill('')); setLocked(false); if (rest.length) { setPhase('buzz'); stage.set('suspense'); setLeft(20); } else settle(-1); return; } reveal(expected.map(word => ({ word, ok: false, given: '' })), { side: t.side, ms: 0, abandoned: true }); };
  const reveal = (mk: Mark[], o: { side: number; ms: number; abandoned?: boolean; n?: number }) => {
    if (!song) return; audio.scene(null); setMarks(mk); setShown(0); setPhase('reveal'); stage.set('coupure'); const step = mk.length > 8 ? 260 : 430;
    const c = o.n ?? mk.filter(m => m.ok).length, perfect = mk.every(m => m.ok), sd = g.sides[o.side], pts = o.side < 0 || o.abandoned ? 0 : t.kind === 'departage' ? Math.max(10, c * 100) : points({ correct: c, total: mk.length, lvl: t.level, streak: sd.streak, jokers: used, finale: t.kind === 'finale', left, timer: base });
    const r: TurnResult = { side: o.side, correct: c, total: mk.length, perfect, points: train ? 0 : pts, jokers: used, ms: Math.round(o.ms), abandoned: o.abandoned };
    mk.forEach((m, i) => later(() => { setShown(i + 1); if (!o.abandoned && o.side >= 0) audio.sfx(m.ok ? 'juste' : 'faux', mk.length > 8 ? .4 : .6); }, 350 + i * step));
    later(() => {
      if (perfect) { stage.set('victoire'); stage.hit(1); stage.burst(t.kind === 'finale' ? 260 : 150, t.kind === 'finale'); audio.sfx('victoire'); audio.sfx('ovation'); } else if (c / mk.length >= .5 && o.side >= 0) { stage.set('chant'); audio.sfx('applaudissements'); } else { stage.set('echec'); audio.sfx('deception'); }
      setRes(r); if (!train) { record(g, t, r, song); const a = applyResult(g, r); setG(a); let n = advance(a); // résultat et suite sauvegardés aussitôt
        if (!n.over && n.turns[n.idx].duel && n.turns[n.idx].second) { const T = n.turns[n.idx], x = secondSong(a, song, cut!, T.level); T.songId = x.song.id; T.cut = x.cut; if (!n.used.includes(x.song.id)) n.used.push(x.song.id); }
        setNext(n); if (n.over) finish(n); else store.current(n);
        const bd = checkBadges(a.sides.flatMap(s => s.members.map(m => m.name))); if (bd.length) later(() => { audio.sfx('badge'); toast(<><b>{bd.length > 1 ? `${bd.length} succès débloqués` : 'Succès débloqué'}</b><br />{bd.map(b => a.sides.length > 1 ? `${b.name} (${b.player})` : b.name).join(', ')}</>, 'or', 4200); }, 1500); }
    }, 550 + mk.length * step);
  };
  const resume = async () => { if (!song || !cut) return; setPhase('resume'); stage.set(t.kind === 'finale' ? 'finale' : 'chant', { tint: cat(song.cat).c }); let k = 0, l = song.lines[0]; for (const x of song.lines) { if (k + x.w.length > cut.start) { l = x; break; } k += x.w.length; } await audio.play(song, Math.max(0, l.w[0][0] - .5), .2); };
  useEffect(() => { if (phase !== 'resume' && phase !== 'integral') return; const iv = setInterval(() => { if (!audio.playing && !paused && audio.rawTime() > 1 && !busy.current) { if (phase === 'integral') { audio.sfx('applaudissements'); setPhase('result'); } else toResult(); } }, 250); return () => clearInterval(iv); }, [phase, paused]);
  const toResult = () => { audio.stop(.6); setPhase('result'); audio.scene('salle'); stage.set(train ? 'loge' : 'menu', { tint: null }); };
  const next = () => { if (!nextG) return; if (nextG.over) { setG(nextG); setPhase('podium'); audio.scene(null); } else { save(nextG); enter(nextG); } };
  const again = (other: boolean, up = 0) => { clearRound(); if (!song) return; const l = clamp(t.level + up, 1, 5), c = other || up ? pickCut(song, l, other && !up ? cut || undefined : undefined) : cut; const n = structuredClone(g); n.turns[0].level = l; n.turns[0].cut = c || undefined; setG(n); arm(song, c); setTrainJ({}); setPhase('intro'); stage.set('loge'); };
  const pause = async (p: boolean) => { setPaused(p); if (p) { if (['sing', 'resume', 'integral'].includes(phase)) audio.stop(.1); } else if (['sing', 'resume', 'integral'].includes(phase) && song) await audio.play(song, Math.max(0, audio.from - 1), .2); };
  const openMenu = () => { setMenu(true); if (!paused) pause(true); };

  // ---------- jokers
  const jokers = train ? Object.fromEntries(JOKERS.map(j => [j.id, !trainJ[j.id]])) as any : S.jokers, noJ = t.kind === 'finale' || t.kind === 'departage';
  const joker = async (j: JokerId) => {
    if (!song || !cut || !jokers[j]) return; if (j === 'mot' && fixed.every(Boolean)) return;
    setUsed(u => u + 1); if (train) setTrainJ(x => ({ ...x, [j]: true })); else { const n = structuredClone(g); n.sides[side].jokers[j] = false; save(n); } audio.sfx('joker'); setLocked(false);
    if (j === 'lettres') setHint(true);
    if (j === 'mot') { const f = fixed.map((x, i) => (x ? -1 : i)).filter(i => i >= 0), i = pick(f); setSlots(s => s.map((x, k) => (k === i ? expected[i].replace(/[«»!?.;:,“”]/g, '').trim() : x))); setFixed(s => s.map((x, k) => x || k === i)); }
    if (j === 'trois') setChoices(threeChoices(song, cut, BUILTIN));
    if (j === 'aide') setAide(true);
    if (j === 'replay') { setReplaying(true); await audio.scene(null); const from = Math.max(0, cut.at - 7); await audio.play(song, from, .2); const iv = setInterval(() => { if (!alive.current) return clearInterval(iv); if (audio.rawTime() >= cut.at || !audio.playing) { clearInterval(iv); audio.stop(.05); audio.sfx('coupure', .5); setReplaying(false); audio.scene('salle'); } }, 25); timers.current.push(iv); }
  };
  // ---------- buzzer clavier et touches
  useEffect(() => { const k = (e: any) => { if (e.key === 'Escape') { if (!menu && !['podium', 'cat', 'song'].includes(phase)) openMenu(); return; } if (phase === 'buzz' && !menu && /^[1-8]$/.test(e.key)) { const i = +e.key - 1; if (canBuzz(i)) buzz(i); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const canBuzz = (i: number) => i < g.sides.length && !out.includes(i) && (!t.among || t.among.includes(i));
  const buzz = (i: number) => { audio.sfx('buzzer'); stage.hit(.8); try { navigator.vibrate?.(80); } catch {} openAnswer(i); };
  // écran toujours allumé
  useEffect(() => { let l: any; const rq = async () => { try { l = await (navigator as any).wakeLock?.request('screen'); } catch {} }; rq(); const v = () => document.visibilityState === 'visible' && rq(); document.addEventListener('visibilitychange', v); return () => { document.removeEventListener('visibilitychange', v); l?.release?.().catch(() => {}); }; }, []);

  if (phase === 'podium') return <Podium g={g} quit={quit} replay={() => replay(g)} />;
  const free = songPool(g, t.level);
  return (
    <main className="ecran plateau" data-phase={phase}>
      <Hud g={g} t={t} side={side} phase={phase} onMenu={openMenu} train={train} left={left} base={phase === 'buzz' ? 20 : t.side < 0 ? 30 : base} paused={paused || aide || replaying} />
      <section className="mx-auto flex w-full max-w-[1500px] flex-col items-center justify-center py-4">
        {phase === 'cat' && <div className="w-full max-w-5xl"><Who me={me} c={S.color}>{t.kind === 'finale' ? 'choisit le thème de la finale' : 'choisit une catégorie'}</Who>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{CATS.map(c => { const n = free.filter(s => s.cat === c.id).length; return <button key={c.id} type="button" data-cat={c.id} disabled={!n} className="affiche min-h-[104px] p-4" style={{ '--c': c.c }} onClick={() => { audio.sfx('whoosh'); setCat(c.id); setPhase('song'); }}><span className="block font-display text-[clamp(21px,2.4vw,30px)] leading-tight">{c.name}</span><span className="mt-1 block text-[15px] opacity-85">{n ? pl(n, 'titre') : 'Déjà chanté ce soir'}</span></button>; })}</div>
          <div className="mt-5 text-center"><Btn v="btn-nu" onClick={() => choose(pick(free))}><LuDices />Laisser le hasard choisir</Btn></div></div>}
        {phase === 'song' && catId && <div className="w-full max-w-3xl"><Who me={me} c={S.color}>choisit sa chanson</Who><div className="grid gap-3">{shuffleOnce(free.filter(s => s.cat === catId), g.id + g.idx).slice(0, 4).map(s => <button key={s.id} type="button" data-song={s.id} className="affiche flex items-center gap-4 p-5" style={{ '--c': cat(s.cat).c }} onClick={() => choose(s)}><span className="min-w-0 flex-1"><span className="block font-display text-[clamp(24px,4vw,36px)] leading-tight">{s.title}</span><span className="block opacity-85">{s.artist}, {s.year}</span></span><LuPlay className="text-3xl" /></button>)}</div><div className="mt-5 text-center"><Btn v="btn-nu" onClick={() => setPhase('cat')}>Changer de catégorie</Btn></div></div>}
        {phase === 'intro' && song && (count ? <div key={count} className="compte font-display text-[min(52vw,60vh)] leading-none text-ivoire drop-shadow-[0_0_60px_#ffb52e]">{count}</div> :
          <div className="carte-manche panneau w-full max-w-2xl p-6 text-center sm:p-9"><p className="m-0 text-lg font-bold text-or">{kindName(g, t)}{!train && `, ${VENUES[t.kind === 'finale' || t.kind === 'departage' ? 5 : solo(g) ? Math.min(4, t.round) : Math.min(5, g.venue)].toLowerCase()}`}</p>
            <h2 className="my-3 text-[clamp(38px,8vw,74px)]">{song.title}</h2><p className="m-0 text-[17px] opacity-85">{song.artist}</p>
            {collective ? <div className="my-5 flex flex-wrap justify-center gap-3">{(t.among || g.sides.map(s => s.id)).map(i => <Avatar key={i} i={g.sides[i].members[0].avatar} size={54} ring={g.sides[i].color} />)}</div> : <div className="my-5 flex items-center justify-center gap-3"><Avatar i={me.avatar} size={62} ring={S.color} /><b className="text-2xl">{me.name}</b></div>}
            {cut ? <p className="m-0 text-xl"><b className="text-or">{lvl.name}</b> : {pl(cut.n, 'mot')} à retrouver</p> : <p className="m-0 text-xl">Chanson entière, sans coupure</p>}
            {t.challenge && <p className="mx-auto mt-4 max-w-md rounded-xl bg-rose/25 p-3 text-lg font-bold">Défi : {t.challenge.charAt(0).toLowerCase() + t.challenge.slice(1)}</p>}
            {t.kind === 'finale' && <p className="mt-3 opacity-90">Points doublés, aucun joker.</p>}{collective && <p className="mt-3 opacity-90">À la coupure, le premier qui buzze répond.</p>}
            {err && <p role="alert" className="mt-4 rounded-lg bg-[#7d0d28] p-3">{err}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3"><Btn v="btn-or btn-xl" data-go onClick={start} disabled={loading}><LuPlay />{loading ? 'Chargement…' : 'En scène'}</Btn>{err && !train && <Btn v="btn-nu" onClick={() => choose(pick(songPool(g, t.level).filter(s => s.id !== song.id)))}>Autre chanson</Btn>}</div></div>)}
        {(phase === 'sing' || phase === 'resume' || phase === 'integral') && song && <Karaoke song={song} cut={cut} marks={phase === 'resume' ? marks : null} />}
        {phase === 'cut' && <h2 className="pop text-center text-[clamp(56px,14vw,190px)] text-ivoire">À toi !</h2>}
        {phase === 'buzz' && song && cut && <div className="w-full"><Holes song={song} cut={cut} /><div className={`mx-auto mt-6 grid w-full max-w-5xl gap-4 ${g.sides.length > 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2'}`}>{g.sides.map((s, i) => <button key={i} type="button" data-buzz={i} className="buzz p-3" style={{ '--c': s.color }} disabled={!canBuzz(i)} onPointerDown={() => canBuzz(i) && buzz(i)} onKeyDown={(e: any) => (e.key === 'Enter' || e.key === ' ') && canBuzz(i) && buzz(i)}><span className="block font-display text-[clamp(26px,4vw,46px)] leading-none">{s.name}</span><span className="mt-1 block font-bold opacity-80">{canBuzz(i) ? `Touche ${i + 1}` : 'Éliminé'}</span></button>)}</div></div>}
        {phase === 'answer' && song && cut && <div className="w-full">
          {collective && <Who me={{ name: S.name, avatar: S.members[0].avatar }} c={S.color}>a la main</Who>}
          <Answer {...{ song, cut, slots, setSlots, fixed, hint, expected, fill, locked, method, host, setHost, propose: () => propose(), disabled: replaying }} />
          {replaying && <p className="mt-3 text-center text-xl font-bold text-or">Écoutez bien…</p>}
          {choices && !locked && method !== 'anim' && <div className="mx-auto mt-4 grid max-w-3xl gap-2">{choices.map((c, i) => <button key={i} type="button" data-choice className="rang min-h-12 border-0 px-4 py-3 text-left text-lg font-bold text-white" onClick={() => { audio.sfx('clic'); setAll(c); }}>{c}</button>)}</div>}
          {choices && method === 'anim' && <div className="mx-auto mt-4 grid max-w-3xl gap-2">{choices.map((c, i) => <div key={i} className="rang px-4 py-3 text-lg font-bold">{c}</div>)}</div>}
        </div>}
        {phase === 'suspense' && <div className="text-center"><div className="mx-auto w-fit sautille"><Avatar i={S.members[0].avatar} size="min(34vw,190px)" ring={S.color} /></div><h2 className="mt-6 text-[clamp(38px,8vw,96px)]">Est-ce que ce sont les bonnes paroles ?</h2></div>}
        {phase === 'reveal' && song && cut && marks && <div className="w-full"><Holes song={song} cut={cut} marks={marks} shown={shown} />{res && <div className="pop mt-6 text-center"><h2 className="m-0 text-[clamp(34px,7vw,84px)] text-or">{res.abandoned ? 'Manche abandonnée' : res.perfect ? (t.kind === 'finale' ? 'Finale sans faute !' : 'Sans faute !') : res.side < 0 ? 'Personne ne l’avait' : `${res.correct} sur ${res.total}`}</h2></div>}</div>}
        {phase === 'result' && (train ? <TrainEnd res={res} song={song!} t={t} again={again} quit={quit} integral={!cut} /> : res && <Result g={g} t={t} res={res} next={next} last={!!nextG?.over} upcoming={nextG} />)}
      </section>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-3">
        {(phase === 'sing' || phase === 'resume' || phase === 'integral') && <><Btn v="btn-nu" onClick={() => pause(!paused)}>{paused ? <LuPlay /> : <LuPause />}{paused ? 'Reprendre' : 'Pause'}</Btn>{phase === 'sing' && <Btn v="btn-nu" data-skip onClick={() => { if (nearCut()) toast('La coupure arrive…'); else skip(); }}><LuSkipForward />Aller à la coupure</Btn>}{phase !== 'sing' && <Btn data-suite onClick={toResult}><LuSkipForward />{phase === 'integral' ? 'Terminer' : 'Voir les scores'}</Btn>}</>}
        {phase === 'reveal' && res && <><Btn v="btn-or" data-resume onClick={resume}><LuMic />Chanter la suite</Btn><Btn v="btn-nu" data-scores onClick={toResult}>{train ? 'Continuer' : 'Voir les scores'}</Btn></>}
        {phase === 'answer' && !replaying && <Controls {...{ method, setMethod: (m: Method) => { setMethod(m); setLocked(false); }, locked, propose: () => propose(), modify: () => setLocked(false), validate, abandon, jokers, joker, noJ, setAll, lang: song!.lang, micOn: set.mic, train, slots, showLast: hostReady() }} />}
      </footer>
      {aide && <Aide g={g} side={side} close={() => setAide(false)} adopt={(x: string) => { setAll(x); setAide(false); if (method === 'anim') setMethod('clavier'); }} />}
      {menu && <Modal title="Pause" close={() => { setMenu(false); pause(false); }}><div className="grid gap-3"><Btn v="btn-or" onClick={() => { setMenu(false); pause(false); }}><LuPlay />Reprendre</Btn>{g.mode === 'soiree' && g.turns.some(x => x.done) && <Btn onClick={() => { const n = { ...structuredClone(g), over: true }; finish(n); setG(n); setMenu(false); audio.stop(); setPhase('podium'); }}><LuFlag />Terminer la soirée et voir le podium</Btn>}<Btn v="btn-nu" onClick={quit}><LuDoorOpen />{train ? 'Quitter l’entraînement' : 'Quitter, la partie est sauvegardée'}</Btn></div></Modal>}
    </main>
  );
  function hostReady() { return method === 'anim' || slots.some(s => norm(s)); }
  function propose() { if (method !== 'anim' && !slots.some(s => norm(s))) { toast('Écrivez au moins un mot avant de proposer.'); return; } (document.activeElement as any)?.blur?.(); audio.sfx('clic'); setLocked(true); }
}
const order = new Map<string, Song[]>(); const shuffleOnce = (l: Song[], key: string) => { const k = key + l.map(s => s.id).join(); if (!order.has(k)) order.set(k, shuffle(l)); return order.get(k)!; };
export const Who = ({ me, c, children }: any) => <div className="mb-5 flex items-center justify-center gap-3"><Avatar i={me.avatar} size={54} ring={c} /><h2 className="m-0 text-[clamp(24px,4.4vw,44px)]">{me.name} {children}</h2></div>;

export function Hud({ g, t, side, phase, onMenu, train, left, base, paused }: any) {
  const timer = (phase === 'answer' || phase === 'buzz') && base > 0, C = 2 * Math.PI * 26, one = solo(g), active = t.side < 0 ? (phase === 'answer' || phase === 'suspense' ? side : -1) : t.side;
  return <header className="mx-auto flex w-full max-w-[1500px] items-center gap-3">
    <Ico label="Pause et options" onClick={onMenu}><LuPause /></Ico>
    <div className="min-w-0 flex-1 overflow-x-auto">{train ? <b className="text-lg">Entraînement</b> : one ? <div className="flex items-center gap-x-4 gap-y-1">
      <div className="leading-tight"><div className="font-display text-[26px] text-or" data-score>{nf(g.sides[0].score)}</div><div className="text-[13px] opacity-80">points</div></div>
      {g.mode === 'solo' && <div className="flex gap-1 text-xl" aria-label={`${g.lives} vies`}>{[0, 1, 2].map(i => <LuHeart key={i} className={i < g.lives ? 'text-rose' : 'opacity-25'} style={{ fill: i < g.lives ? '#ff3da5' : 'none' }} />)}</div>}
      <ol className="m-0 ml-auto hidden list-none items-center gap-1.5 p-0 sm:flex" aria-label="Paliers">{(g.mode === 'solo' ? VENUES : [VENUES[0], VENUES[1], VENUES[2], VENUES[5]]).map((v, i, a) => { const at = t.kind === 'finale' ? a.length - 1 : t.round; return <li key={v} className={`rounded-lg px-2.5 py-1.5 text-[14px] font-bold ${i === at ? 'bg-or text-[#2b1500]' : i < at ? 'bg-white/20' : 'bg-black/35 opacity-70'}`}>{v.replace(/^(Le|La) /, '').replace(/^./, c => c.toUpperCase())}</li>; })}</ol></div>
      : <ul className="m-0 flex list-none gap-2 p-1" aria-label="Scores">{g.sides.map((s: any) => <li key={s.id} className="flex items-center gap-2 rounded-xl bg-black/40 py-1 pl-1 pr-3 transition-all" style={{ boxShadow: s.id === active ? `0 0 0 2.500px ${s.color}, 0 0 20px ${s.color}88` : 'none', opacity: s.id === active || active < 0 ? 1 : .62 }}><Avatar i={s.members[0].avatar} size={36} /><span className="leading-tight"><span className="block max-w-28 truncate text-[14px] font-bold">{s.name}</span><span className="block font-display text-[17px]" style={{ color: s.color }}>{nf(s.score)}</span></span></li>)}</ul>}</div>
    {timer && <div className={'relative h-[60px] w-[60px] flex-none ' + (left <= 5 && !paused ? 'urgent' : '')} role="timer" aria-label={`${left} secondes`}><svg viewBox="0 0 60 60" className="chrono h-full w-full -rotate-90"><circle cx="30" cy="30" r="26" fill="#05041ccc" stroke="#ffffff2b" strokeWidth="6" /><circle cx="30" cy="30" r="26" fill="none" stroke={left <= 10 ? '#ff5a6e' : '#ffc94a'} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, left / base))} /></svg><b className="absolute inset-0 grid place-items-center font-display text-[23px] font-normal">{left}</b></div>}
    <FullBtn />
  </header>;
}
function ctxLines(song: Song, cut: Cut) { let k = 0; const L = song.lines.map((l, i) => { const a = k; k += l.w.length; return { l, a, b: k, i }; }), f = L.findIndex(x => x.b > cut.start), e = L.findIndex(x => x.b >= cut.start + cut.n); const from = cut.start === L[f].a || cut.n < 7 ? Math.max(0, f - 1) : f; return L.slice(from, e + 1); }
const fit = (n: number) => ({ fontSize: `calc(clamp(${n > 8 ? 21 : 26}px, min(${n > 8 ? 3.5 : n > 4 ? 4.6 : 5.6}vw, ${n > 8 ? 6.5 : 8.5}vh), ${n > 8 ? 60 : 88}px) * var(--echelle) / var(--z, 1))` });
function Holes({ song, cut, marks, shown = 0 }: { song: Song; cut: Cut; marks?: Mark[]; shown?: number }) {
  return <div className="paroles" style={fit(cut.n)} lang={song.lang}>{ctxLines(song, cut).map(({ l, a, i }) => <div key={i}>{l.w.map((w, j) => { const k = a + j - cut.start; if (k < 0) return <span key={j} className="mot" style={{ '--p': 100 }}>{w[2]}</span>; if (!marks) return <span key={j} className="trou" />; const m = marks[k]; if (!m) return null; return k < shown ? <span key={j + 'r'} data-mark={m.ok ? 'ok' : 'ko'} className={'rep ' + (m.ok ? 'ok' : 'ko')}><span className="mr-[.15em] align-[.1em] text-[.5em]">{m.ok ? '✓' : '✗'}</span>{w[2]}{!m.ok && m.given && <small>{m.given}</small>}</span> : <span key={j} className="rep cache">{'m'.repeat(3)}</span>; })}</div>)}</div>;
}
function Answer({ song, cut, slots, setSlots, fixed, hint, expected, fill, locked, method, host, setHost, propose, disabled }: any) {
  const box = useRef<any>(null), focus = (i: number) => { const e = box.current?.querySelectorAll('input')[clamp(i, 0, cut.n - 1)]; e?.focus(); };
  useEffect(() => { if (method === 'clavier' && !locked && !disabled) { const i = slots.findIndex((s: string, k: number) => !s && !fixed[k]); focus(i < 0 ? 0 : i); } }, [method, locked, disabled]);
  const nextFree = (i: number) => { while (i < cut.n - 1 && fixed[i]) i++; return i; };
  if (method === 'anim') return <HostPanel {...{ song, cut, expected, host, setHost, locked, fixed, hint }} />;
  return <div ref={box} className="paroles" style={fit(cut.n)} lang={song.lang}>{ctxLines(song, cut).map(({ l, a, i }: any) => <div key={i}>{l.w.map((w: any, j: number) => { const k = a + j - cut.start; if (k < 0) return <span key={j} className="mot" style={{ '--p': 100 }}>{w[2]}</span>; if (k >= cut.n) return null; const ph = hint ? (expected[k].match(/[\p{L}\p{N}]/u)?.[0] || '').toUpperCase() + '…' : '';
    return <span key={j} className={'case ' + (fixed[k] ? 'fixe' : '')}><input value={slots[k] || ''} readOnly={fixed[k] || locked || disabled} placeholder={ph} aria-label={`Mot manquant ${k + 1} sur ${cut.n}${hint ? `, commence par ${ph[0]}` : ''}`} data-slot={k} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} size={1} enterKeyHint={k === cut.n - 1 ? 'done' : 'next'}
      onChange={(e: any) => { let v: string = e.target.value; if (/\s/.test(v)) { const parts = v.split(/\s+/).filter(Boolean); if (!parts.length) return; const end = fill(k, parts); if (parts.length > 1 || /\s$/.test(v)) requestAnimationFrame(() => focus(nextFree(Math.max(k + 1, end)))); return; } setSlots((s: string[]) => s.map((x, z) => (z === k ? v : x))); }}
      onKeyDown={(e: any) => { const el = e.target; if (e.key === 'Enter') { e.preventDefault(); const n = slots.findIndex((s: string, z: number) => z > k && !s && !fixed[z]); if (n >= 0) focus(n); else propose(); } else if (e.key === 'Backspace' && !el.value) { e.preventDefault(); let p = k - 1; while (p > 0 && fixed[p]) p--; focus(p); } else if (e.key === 'ArrowRight' && el.selectionStart === el.value.length) { e.preventDefault(); focus(k + 1); } else if (e.key === 'ArrowLeft' && el.selectionEnd === 0) { e.preventDefault(); focus(k - 1); } else if (e.key === ' ' && el.value && el.selectionStart === el.value.length) { e.preventDefault(); focus(nextFree(k + 1)); } }} /><span className="sz" aria-hidden="true">{slots[k] || ph}</span></span>; })}</div>)}</div>;
}
function HostPanel({ song, cut, expected, host, setHost, locked, fixed, hint }: any) {
  const [see, setSee] = useState(false);
  return <div><Holes song={song} cut={cut} />{hint && <p className="mt-3 text-center text-xl font-bold text-or">Initiales : {expected.map((w: string) => (w.match(/[\p{L}\p{N}]/u)?.[0] || '').toUpperCase()).join('  ')}</p>}{fixed.some(Boolean) && <p className="mt-2 text-center text-xl font-bold text-or">Mot offert : {expected.filter((_: any, i: number) => fixed[i]).join(', ')}</p>}
    <div className="panneau mx-auto mt-5 max-w-3xl p-4 text-center">{!see ? <><p className="mt-0 text-lg">Le candidat chante la suite devant tout le monde. L’animateur, et lui seul, regarde la réponse puis valide chaque mot.</p><Btn v="btn-nu" data-host onClick={() => setSee(true)}>Je suis l’animateur, voir la réponse</Btn></> : <><p className="mt-0">Touchez les mots chantés correctement.</p><div className="flex flex-wrap justify-center gap-2">{expected.map((w: string, i: number) => <button key={i} type="button" data-hostword disabled={locked || fixed[i]} aria-pressed={host[i] || fixed[i]} className="min-h-12 rounded-lg border-0 px-4 text-lg font-bold" style={{ background: host[i] || fixed[i] ? 'var(--juste)' : '#ffffff22', color: host[i] || fixed[i] ? '#06122a' : '#fff' }} onClick={() => { audio.sfx('clic'); setHost(host.map((x: boolean, k: number) => (k === i ? !x : x))); }}>{host[i] || fixed[i] ? '✓ ' : ''}{w}</button>)}</div>{!locked && <div className="mt-3 flex justify-center gap-3"><Btn v="btn-nu" data-hostall onClick={() => setHost(host.map(() => true))}><LuCheck />Tout est juste</Btn><Btn v="btn-nu" onClick={() => setHost(host.map(() => false))}><LuX />Rien</Btn></div>}</>}</div></div>;
}
function Controls({ method, setMethod, locked, propose, modify, validate, abandon, jokers, joker, noJ, setAll, lang, micOn, train, showLast }: any) {
  const [open, setOpen] = useState(false), [sure, setSure] = useState(false), [rec, setRec] = useState<Listen | null>(null), ref = useRef<any>(null); useEffect(() => () => ref.current?.stop(), []); useEffect(() => { if (locked || method !== 'micro') { ref.current?.stop(); } }, [locked, method]);
  const mic = () => { if (rec) { rec.stop(); return; } const l = listen(lang, setAll, e => { ref.current = null; setRec(null); if (e) { toast(e); } }); ref.current = l; setRec(l); };
  const nb = Object.values(jokers).filter(Boolean).length;
  return <div className="grid w-full gap-3">
    {!locked && <div className="mx-auto w-full max-w-xl"><Seg label="Façon de répondre" value={method} set={(m: Method) => { if (m === 'micro' && !micOn) { toast('Le micro est désactivé dans les paramètres.'); return; } if (m === 'micro' && !speechAvailable()) { toast('Ce navigateur ne propose pas la reconnaissance vocale. Écrivez, ou chantez devant l’animateur.'); return; } setMethod(m); }} options={[['clavier', <span className="flex items-center justify-center gap-1.5"><LuKeyboard />Écrire</span>], ['micro', <span className="flex items-center justify-center gap-1.5"><LuMic />Dicter</span>], ['anim', <span className="flex items-center justify-center gap-1.5"><LuMegaphone />Chanter</span>]]} /></div>}
    {!locked && method === 'micro' && <div className="text-center"><Btn v={rec ? 'btn-rouge' : ''} className={rec ? 'ecoute' : ''} data-mic onClick={mic}><LuMic />{rec ? 'Je vous écoute, touchez pour arrêter' : 'Parler ou chanter dans le micro'}</Btn></div>}
    <div className="flex flex-wrap justify-center gap-3">{locked ? <><Btn v="btn-or" data-valider onClick={validate} sfx={null}><LuLock />Valider définitivement ma réponse</Btn><Btn v="btn-nu" data-modifier onClick={modify}><LuPencil />Modifier ma réponse</Btn></> : <Btn v="btn-or" data-proposer onClick={propose} disabled={!showLast}><LuCheck />Proposer ma réponse</Btn>}
      <Btn data-joker onClick={() => setOpen(true)} disabled={noJ || !nb}><LuSparkles />{noJ ? 'Sans joker' : `Utiliser un joker (${nb})`}</Btn><Btn v="btn-nu" data-abandon onClick={() => setSure(true)}><LuFlag />{train ? 'Voir la réponse' : 'Abandonner la manche'}</Btn></div>
    {open && <Modal title="Vos jokers" close={() => setOpen(false)}><p className="mt-0">Chacun ne sert qu’une fois par partie{train ? ' (ici, une fois par essai)' : ' et réduit les points de 15 %'}.</p><div className="grid gap-2">{JOKERS.map(j => { const I = JI[j.id], ok = jokers[j.id]; return <button key={j.id} type="button" data-j={j.id} disabled={!ok} className="rang flex min-h-16 items-center gap-4 border-0 px-4 py-2 text-left text-white disabled:opacity-40" onClick={() => { setOpen(false); joker(j.id); }}><I className="flex-none text-2xl text-or" /><span className="flex-1"><b className="block text-lg">{j.name}</b><span className="text-[15px] opacity-85">{j.desc}</span></span><b className="text-[15px]">{ok ? 'Disponible' : 'Utilisé'}</b></button>; })}</div></Modal>}
    {sure && <Modal title={train ? 'Voir la réponse ?' : 'Abandonner la manche ?'} close={() => setSure(false)}><p className="mt-0">{train ? 'Les bonnes paroles vont s’afficher.' : 'Aucun point ne sera marqué et la série de sans-faute repart à zéro.'}</p><div className="flex flex-wrap gap-3"><Btn v="btn-rouge" data-abandon-oui onClick={() => { setSure(false); abandon(); }}>{train ? 'Afficher les paroles' : 'Abandonner la manche'}</Btn><Btn v="btn-nu" onClick={() => setSure(false)}>Continuer à chercher</Btn></div></Modal>}
  </div>;
}
function Aide({ g, side, close, adopt }: any) {
  const S = g.sides[side], others = g.sides.length > 1 ? g.sides.filter((s: any) => s.id !== side).map((s: any) => ({ n: s.name, a: s.members[0].avatar })) : S.members.length > 1 ? S.members.map((m: any) => ({ n: m.name, a: m.avatar })) : [{ n: 'Votre entourage', a: 11 }], [v, setV] = useState<string[]>(others.map(() => ''));
  return <Modal title="Aide des autres participants" close={close} wide><p className="mt-0">Le chrono est arrêté. {g.sides.length > 1 ? 'Chacun peut souffler sa version ; adoptez celle qui vous convainc.' : 'Demandez à une personne près de vous d’écrire sa version, ou refermez pour continuer seul.'}</p><div className="grid gap-3">{others.map((o: any, i: number) => <div key={i} className="flex flex-wrap items-center gap-3"><Avatar i={o.a} size={44} /><label className="min-w-0 flex-1 basis-56"><span className="block text-[15px] font-bold">{o.n}</span><input className="champ" data-aide value={v[i]} placeholder="Les paroles, selon vous" onChange={(e: any) => setV(v.map((x, k) => (k === i ? e.target.value : x)))} /></label><Btn disabled={!norm(v[i])} onClick={() => adopt(v[i])}>Adopter</Btn></div>)}</div><div className="mt-5"><Btn v="btn-nu" onClick={close}>Reprendre le chrono</Btn></div></Modal>;
}
function useCount(to: number) { const [v, s] = useState(0); useEffect(() => { let id = 0; const a = performance.now(); const f = (n: number) => { const k = Math.min(1, (n - a) / 1100); s(to * (1 - (1 - k) ** 3)); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [to]); return v; }
export function Result({ g, t, res, next, last, upcoming }: any) {
  const v = useCount(res.points), sorted = [...g.sides].sort((a: any, b: any) => b.score - a.score), top = Math.max(1, sorted[0].score), s = res.side >= 0 ? g.sides[res.side] : null, u = upcoming && !upcoming.over ? upcoming.turns[upcoming.idx] : null, lost = solo(g) && g.mode === 'solo' && res.correct / res.total < .5 && t.kind === 'tour';
  const bonus = t.duel && t.second && t.kind === 'duel' ? g.turns.find((x: Turn) => x.duel === t.duel && x.done?.bonus)?.done : null;
  return <div className="panneau w-full max-w-3xl p-5 sm:p-8"><div className="text-center">{s ? <><p className="m-0 text-lg font-bold">{s.name}{res.abandoned ? ' abandonne la manche' : ''}</p><div className="font-display text-[clamp(56px,13vw,120px)] leading-none text-or" data-points>+{nf(Math.round(v / 10) * 10)}</div><p className="mx-auto mb-0 mt-2 max-w-lg text-[17px]">{g.dz ? (res.perfect ? 'Tout juste' : res.correct ? 'Presque' : 'Raté') : `${pl(res.correct, 'mot juste', 'mots justes')} sur ${res.total}`}{res.perfect && s.streak > 1 ? `, série de ${s.streak} sans-faute (×${String(streakMult(s.streak - 1)).replace('.', ',')})` : ''}{res.jokers ? `, ${pl(res.jokers, 'joker')} utilisé${res.jokers > 1 ? 's' : ''}` : ''}{t.kind === 'finale' ? ', points doublés' : ''}.</p></> : <h2 className="m-0 text-4xl">Aucun point sur cette manche</h2>}
    {lost && <p className="mt-3 font-bold text-rose">{g.lives > 0 ? `Une vie perdue : il en reste ${g.lives}. On rejoue ce palier.` : 'Dernière vie perdue, le rideau tombe.'}</p>}{bonus && <p className="mt-3 font-bold text-cyan">{g.sides[bonus.side].name} remporte le duel : +{nf(bonus.bonus)}</p>}</div>
    {!solo(g) && <ol className="m-0 mt-5 grid list-none gap-2 p-0" aria-label="Tableau des scores">{sorted.map((x: any) => <li key={x.id} className="relative flex items-center gap-3 overflow-hidden rounded-xl bg-black/35 p-2"><span className="absolute inset-y-0 left-0 opacity-35 transition-all duration-1000" style={{ width: `${(x.score / top) * 100}%`, background: x.color }} /><Avatar i={x.members[0].avatar} size={44} className="relative" /><b className="relative flex-1 truncate text-lg">{x.name}</b><span className="relative font-display text-2xl" data-board={x.id}>{nf(x.score)}</span></li>)}</ol>}
    <div className="mt-6 text-center"><Btn v="btn-or" className="text-lg" data-next onClick={next}>{last ? 'Voir le podium' : u?.kind === 'finale' && t.kind !== 'finale' ? 'Entrer en grande finale' : u?.kind === 'departage' ? 'Lancer le départage' : u && !solo(g) && u.side >= 0 ? `Au tour de ${turnMember(upcoming, u).name}` : 'Manche suivante'}</Btn></div></div>;
}
function TrainEnd({ res, song, t, again, quit, integral }: any) {
  const lv = levelsOf(song), up = lv.includes(t.level + 1);
  return <div className="panneau w-full max-w-xl p-6 text-center"><h2 className="m-0 text-4xl">{integral ? 'Bravo !' : res?.perfect ? 'Passage maîtrisé' : `${res?.correct ?? 0} sur ${res?.total ?? 0}`}</h2><p>{song.title}{!integral && `, niveau ${level(t.level).name}`}</p><div className="grid gap-3"><Btn v="btn-or" onClick={() => again(false)}><LuRotateCcw />{integral ? 'Rechanter' : 'Rejouer ce passage'}</Btn>{!integral && <Btn onClick={() => again(true)}><LuDices />Autre passage</Btn>}{!integral && up && <Btn onClick={() => again(false, 1)}>Passer au niveau {level(t.level + 1).name}</Btn>}<Btn v="btn-nu" onClick={quit}><LuDoorOpen />Quitter l’entraînement</Btn></div></div>;
}
