import { LW, LH, ATOI, REFRAIN, ATOI_X, ATOI_W } from './logo-paths';
const X = 14, Y = 112, W = LW - 28, H = 188;
// Ampoules de l'enseigne : le cadre est « l'emplacement du mot manquant », signature du jeu.
const bulbs = (() => { const o: [number, number][] = [], nx = 22, ny = 6; const gap0 = ATOI_X - 26, gap1 = ATOI_X + ATOI_W + 26; for (let i = 0; i <= nx; i++) { const x = X + (W * i) / nx; if (x < gap0 || x > gap1) o.push([x, Y]); } for (let i = 1; i < ny; i++) o.push([X + W, Y + (H * i) / ny]); for (let i = nx; i >= 0; i--) o.push([X + (W * i) / nx, Y + H]); for (let i = ny - 1; i > 0; i--) o.push([X, Y + (H * i) / ny]); return o; })();
export function Logo({ className = '' }: { className?: string }) {
  const g0 = ATOI_X - 26, g1 = ATOI_X + ATOI_W + 26;
  return (
    <svg viewBox={`0 -24 ${LW} ${LH + 24}`} className={'logo ' + className} role="img" aria-label="À toi le refrain !">
      <defs>
        <linearGradient id="lg-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6d6" /><stop offset=".38" stopColor="#ffd35c" /><stop offset=".55" stopColor="#f0a51e" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
        <linearGradient id="lg-fond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a14a8" /><stop offset="1" stopColor="#160a4d" /></linearGradient>
      </defs>
      <path d={`M${g0} ${Y}H${X}V${Y + H}H${X + W}V${Y}H${g1}`} fill="url(#lg-fond)" stroke="none" opacity=".92" />
      <path d={`M${g0} ${Y}H${X}V${Y + H}H${X + W}V${Y}H${g1}`} fill="none" stroke="#ffc94a" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      <path d={REFRAIN} fill="#0b0630" transform="translate(5 7)" />
      <path d={REFRAIN} fill="url(#lg-or)" />
      <g className="neon"><path d={ATOI} fill="none" stroke="#ff3da5" strokeWidth="13" opacity=".28" strokeLinejoin="round" /><path d={ATOI} fill="none" stroke="#ff6cbc" strokeWidth="5" strokeLinejoin="round" /><path d={ATOI} fill="#fff" /></g>
      {bulbs.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6.4" className={'bulb b' + (i % 3)} />)}
    </svg>
  );
}
