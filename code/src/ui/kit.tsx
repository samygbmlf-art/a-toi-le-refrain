import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { LuArrowLeft, LuMaximize, LuMinimize, LuX } from 'react-icons/lu';
import { store } from '../lib/db';
import { audio, type Sfx } from '../lib/audio';
export const useStore = <T,>(f: (d: ReturnType<typeof store.get>) => T): T => f(useSyncExternalStore(store.sub, store.get));
export function Btn({ v = '', className = '', onClick, sfx = 'clic', children, ...p }: { v?: string; className?: string; onClick?: any; sfx?: Sfx | null; children?: any;[k: string]: any }) {
  return <button type="button" className={`btn ${v} ${className}`} onClick={(e: any) => { if (sfx) audio.sfx(sfx); onClick?.(e); }} {...p}>{children}</button>;
}
export const Ico = ({ label, onClick, children, className = '', ...p }: any) => <button type="button" className={'ico ' + className} aria-label={label} title={label} onClick={(e: any) => { audio.sfx('clic', .7); onClick?.(e); }} {...p}>{children}</button>;
export const canFull = () => typeof document !== 'undefined' && !!(document.documentElement.requestFullscreen || (document.documentElement as any).webkitRequestFullscreen);
export function useFull(): [boolean, () => Promise<string | void>] {
  const [f, set] = useState(!!document.fullscreenElement); useEffect(() => { const h = () => set(!!(document.fullscreenElement || (document as any).webkitFullscreenElement)); document.addEventListener('fullscreenchange', h); document.addEventListener('webkitfullscreenchange', h); return () => { document.removeEventListener('fullscreenchange', h); document.removeEventListener('webkitfullscreenchange', h); }; }, []);
  return [f, async () => { const d: any = document, e: any = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else await (e.requestFullscreen || e.webkitRequestFullscreen).call(e); } catch { toast('Le plein écran n’est pas autorisé ici. Installez l’application pour jouer sans barre de navigation.'); } }];
}
export function FullBtn() { const [f, t] = useFull(); return canFull() ? <Ico label={f ? 'Quitter le plein écran' : 'Plein écran'} onClick={t}>{f ? <LuMinimize /> : <LuMaximize />}</Ico> : null; }
export function Head({ title, back, children }: { title: string; back: () => void; children?: any }) {
  return <header className="mx-auto mb-4 flex w-full max-w-5xl items-center gap-3"><Ico label="Retour" onClick={back}><LuArrowLeft /></Ico><h1 className="m-0 min-w-0 flex-1 truncate text-[clamp(26px,5vw,42px)]">{title}</h1>{children}<FullBtn /></header>;
}
export function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) { return <button type="button" role="switch" aria-checked={on} aria-label={label} className="bascule" onClick={() => { audio.sfx('clic'); set(!on); }} />; }
export function Seg({ value, set, options, label }: { value: any; set: (v: any) => void; options: [any, any][]; label: string }) { return <div className="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => { audio.sfx('clic', .7); set(v); }}>{t}</button>)}</div>; }
export function Slider({ value, set, min = 0, max = 1, step = .01, label, onUp }: any) { return <input type="range" min={min} max={max} step={step} value={value} aria-label={label} style={{ '--v': `${((value - min) / (max - min)) * 100}%` }} onChange={(e: any) => set(+e.target.value)} onPointerUp={onUp} onKeyUp={onUp} />; }
export function Modal({ title, close, children, wide }: { title: string; close?: () => void; children?: any; wide?: boolean }) {
  const r = useRef<any>(null); useEffect(() => { const prev: any = document.activeElement; r.current?.focus(); const k = (e: any) => { if (e.key === 'Escape' && close) { e.stopPropagation(); close(); } }; addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); prev?.focus?.(); }; }, []);
  return <div className="fondu fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-[#05041cc9] p-4" onClick={(e: any) => e.target === e.currentTarget && close?.()}><div ref={r} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`panneau pop w-full outline-none ${wide ? 'max-w-3xl' : 'max-w-lg'} p-5 sm:p-6`}><div className="mb-3 flex items-start gap-3"><h2 className="m-0 flex-1 text-[28px]">{title}</h2>{close && <Ico label="Fermer" onClick={close}><LuX /></Ico>}</div>{children}</div></div>;
}
let toasts: { id: number; t: any; k: string }[] = [], tid = 0; const ts = new Set<() => void>(); const emit = () => ts.forEach(f => f());
export function toast(t: any, k = 'info', ms = 4600) { const id = ++tid; toasts = [...toasts.slice(-2), { id, t, k }]; emit(); setTimeout(() => { toasts = toasts.filter(x => x.id !== id); emit(); }, ms); }
export function Toasts() { const l = useSyncExternalStore(f => { ts.add(f); return () => ts.delete(f); }, () => toasts); return <div className="pointer-events-none fixed inset-x-0 top-[max(14px,env(safe-area-inset-top))] z-[80] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">{l.map(x => <div key={x.id} className={`pop max-w-xl rounded-xl px-5 py-3 text-center font-semibold shadow-2xl ${x.k === 'or' ? 'bg-or text-[#2b1500]' : 'bg-ivoire text-[#1a0f52]'}`}>{x.t}</div>)}</div>; }
export const Vide = ({ children }: any) => <div className="panneau mx-auto max-w-xl p-8 text-center text-lg">{children}</div>;
