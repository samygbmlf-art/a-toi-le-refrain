import { Component, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Game, Song } from './types';
import { store } from './lib/db';
import { audio } from './lib/audio';
import { newSide, createGame } from './lib/game';
import { Stage, stage } from './ui/Stage';
import { Btn, Toasts, useStore } from './ui/kit';
import { Logo } from './ui/Logo';
import { Menu, Rules, SettingsScreen, Splash } from './screens/Misc';
import { Setup } from './screens/Setup';
import { Show } from './screens/Show';
import { DeezerShow } from './screens/Deezer';
import { Library } from './screens/Library';
import { Editor } from './screens/Editor';
import { Boards } from './screens/Boards';
class Garde extends Component { constructor(p: any) { super(p); this.state = { e: null }; } static getDerivedStateFromError(e: any) { return { e }; } componentDidCatch(e: any) { console.error(e); audio.stop(); } render() { return this.state.e ? <main className="ecran grid place-items-center"><div className="panneau max-w-lg p-7 text-center"><h1 className="mt-0 text-4xl">Incident technique</h1><p>Un imprévu a interrompu le spectacle. Votre partie est sauvegardée à la dernière manche.</p><Btn v="btn-or" onClick={() => location.reload()}>Recharger l’application</Btn></div></main> : this.props.children; } }
function App() {
  const ready = useStore(d => d.ready), set = useStore(d => d.settings), [s, setS] = useState<any>({ n: 'splash' }), [k, setK] = useState(0);
  useEffect(() => { const c = document.documentElement.classList; c.toggle('daltonien', set.daltonien); c.toggle('calme', !set.anim); document.documentElement.style.setProperty('--echelle', String(set.textSize)); }, [set]);
  const go = (n: string, o: any = {}) => { if (k) { audio.sfx('whoosh', .5); stage.confetti.length = 0; } setK(k + 1); setS({ n, ...o }); };
  const home = () => go('menu'), show = (g: Game) => go('show', { g });
  const replay = (g: Game) => show(createGame({ mode: g.mode, format: g.format, teams: g.teams, sides: g.sides.map(x => ({ name: x.name, members: x.members })), rounds: g.rounds, level: g.level, dz: g.dz }));
  if (!ready) return <main className="ecran grid place-items-center"><Logo className="w-[min(86vw,560px)]" /></main>;
  const V: Record<string, () => any> = {
    splash: () => <Splash enter={home} />, menu: () => <Menu go={go} resume={show} />, rapide: () => <Setup mode="rapide" back={home} launch={show} />, solo: () => <Setup mode="solo" back={home} launch={show} />, multi: () => <Setup deezer={s.dz} mode="multi" back={home} launch={show} />, soiree: () => <Setup mode="soiree" back={home} launch={show} />,
    training: () => <Library practice back={home} train={g => go('show', { g, from: 'training' })} edit={x => go('editor', { song: x, from: 'training' })} />, library: () => <Library back={home} train={g => go('show', { g, from: 'library' })} edit={x => go('editor', { song: x, from: 'library' })} />,
    editor: () => <Editor song={s.song} back={() => go(s.from || 'library')} />, boards: () => <Boards back={home} play={() => go('rapide')} />, rules: () => <Rules back={home} play={() => go('rapide')} />, settings: () => <SettingsScreen back={home} />, show: () => s.g.dz ? <DeezerShow initial={s.g} quit={home} replay={replay} /> : <Show initial={s.g} quit={() => go(s.from || 'menu')} replay={replay} />,
  };
  return <><div key={k} className="contents">{V[s.n]()}</div>{k > 0 && s.n !== 'splash' && <div key={'b' + k} className="balayage" />}</>;
}
store.load(); createRoot(document.getElementById('root')).render(<Garde><Stage /><App /><Toasts /></Garde>);
if (location.hash === '#test') window.__jeu = { audio, store, stage, newSide };
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.__ASSETS__ && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
