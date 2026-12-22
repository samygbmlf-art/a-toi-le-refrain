import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../lib/audio';
import type { Cut, Song } from '../types';
import type { Mark } from '../lib/lyrics';
/** Paroles synchronisées : chaque mot se remplit au rythme de l'horloge audio, hors rendu React. */
export function Karaoke({ song, cut, marks, small }: { song: Song; cut?: Cut | null; marks?: Mark[] | null; small?: boolean }) {
  const [li, setLi] = useState(0), [wait, setWait] = useState(0), box = useRef<any>(null), cur = useRef(-1);
  const starts = useMemo(() => { let k = 0; return song.lines.map(l => { const a = k; k += l.w.length; return a; }); }, [song]);
  useEffect(() => {
    let id = 0; cur.current = -1; const L = song.lines;
    const f = () => {
      id = requestAnimationFrame(f); const t = audio.time(); let i = 0; while (i < L.length - 1 && t >= Math.min(L[i + 1].w[0][0] - .12, Math.max(L[i].w.at(-1)![1] + .25, L[i + 1].w[0][0] - 1.1))) i++;
      if (i !== cur.current) { cur.current = i; setLi(i); } const gap = L[i].w[0][0] - t; setWait(gap > .25 && gap < 4.2 ? Math.min(4, Math.ceil(gap)) : 0);
      box.current?.querySelectorAll('[data-a]').forEach((e: any) => { const a = +e.dataset.a, b = +e.dataset.b, p = Math.max(0, Math.min(1, (t - a) / (b - a))); e.style.setProperty('--p', p >= 1 ? 100 : p * 97 - 3 * (p === 0 ? 1 : 0)); e.classList.toggle('on', p > 0 && p < 1); });
    }; f(); return () => cancelAnimationFrame(id);
  }, [song]);
  const line = (i: number) => song.lines[i]?.w.map((w, j) => { const k = starts[i] + j, m = cut && k >= cut.start && k < cut.start + cut.n; if (m && marks) { const x = marks[k - cut!.start]; return <span key={k} className={'rep ' + (x.ok ? 'ok' : 'ko')} style={{ animation: 'none' }}>{w[2]}</span>; } if (cut && !marks && k >= cut.start) return <span key={k} className="trou" aria-label="mot manquant" />; return <span key={k} className="mot" data-a={w[0]} data-b={w[1]}>{w[2]}</span>; });
  const hidden = !!cut && !marks && starts[li] >= cut.start + cut.n;
  return <div ref={box} className="paroles w-full" style={small ? { fontSize: 'clamp(22px,4vw,40px)' } : undefined}>
    <div className="mx-auto mb-2 flex h-4 justify-center gap-3" aria-hidden="true">{[4, 3, 2, 1].map(n => <i key={n} className="h-3.5 w-3.5 rounded-full transition-all duration-200" style={{ background: wait >= n ? '#ffc94a' : 'transparent', boxShadow: wait >= n ? '0 0 14px #ffb52e' : 'none' }} />)}</div>
    {!hidden && <div key={li} className="ligne" lang={song.lang}>{line(li)}</div>}{li + 1 < song.lines.length && !hidden && <div key={'s' + li} className="suivante" lang={song.lang}>{line(li + 1)}</div>}
  </div>;
}
