type A = { n: string; bg: string; skin: string; hair: string; cloth: string; h: number; x: number; m: number };
export const AVATARS: A[] = [
  { n: 'La diva', bg: '#7a2cff', skin: '#8d5534', hair: '#1c0f2e', cloth: '#ffc94a', h: 0, x: 1, m: 1 }, { n: 'Le rockeur', bg: '#ff3d5a', skin: '#f2c19a', hair: '#1a1a2e', cloth: '#222246', h: 1, x: 2, m: 2 },
  { n: 'La popstar', bg: '#18b7d9', skin: '#f7d0b1', hair: '#ff5cb4', cloth: '#fff', h: 2, x: 3, m: 0 }, { n: 'Le crooner', bg: '#ff9d2e', skin: '#e2a878', hair: '#3b2314', cloth: '#1b1f5e', h: 3, x: 0, m: 0 },
  { n: 'Le rappeur', bg: '#3d6bff', skin: '#6b3f26', hair: '#12121f', cloth: '#ff3da5', h: 4, x: 2, m: 0 }, { n: 'La jazzwoman', bg: '#1fae8a', skin: '#a66a43', hair: '#2a1530', cloth: '#ff5a5f', h: 5, x: 1, m: 1 },
  { n: 'Le DJ', bg: '#b03dff', skin: '#f5cda6', hair: '#35e0ff', cloth: '#17173a', h: 6, x: 4, m: 0 }, { n: 'La punk', bg: '#263cff', skin: '#ffdcc4', hair: '#8dff7a', cloth: '#ff3d5a', h: 7, x: 0, m: 2 },
  { n: 'Le ténor', bg: '#d9284f', skin: '#f0b98f', hair: '#e9e6f5', cloth: '#101035', h: 8, x: 5, m: 1 }, { n: 'La chanteuse folk', bg: '#ff7a45', skin: '#f9d3b0', hair: '#b4521e', cloth: '#1c8f7a', h: 9, x: 0, m: 0 },
  { n: 'Le chanteur disco', bg: '#5d2be0', skin: '#c58a5c', hair: '#4a2512', cloth: '#fff1c4', h: 10, x: 3, m: 1 }, { n: 'La choriste', bg: '#0fa3ff', skin: '#7b4a2c', hair: '#ffc94a', cloth: '#7a2cff', h: 11, x: 1, m: 2 },
];
const back = (h: number, c: string) => ({
  0: <circle cx="50" cy="38" r="31" fill={c} />, 2: <path d="M22 80V42a28 28 0 0 1 56 0v38z" fill={c} />, 5: <><circle cx="50" cy="15" r="12" fill={c} /></>, 9: <path d="M24 88C18 60 20 16 50 16s32 44 26 72z" fill={c} />, 10: <path d="M23 52c-6-30 12-39 27-39s33 9 27 39l-6 8H29z" fill={c} />, 11: <><circle cx="24" cy="34" r="14" fill={c} /><circle cx="76" cy="34" r="14" fill={c} /></>,
} as any)[h] || null;
const front = (h: number, c: string) => ({
  0: <path d="M30 40c4-14 36-14 40 0-10-6-30-6-40 0z" fill={c} />, 1: <path d="M29 44c-3-20 8-28 20-27 5-8 20-6 18 2 8 4 7 16 4 25-3-10-8-14-14-14-9 0-22-1-28 14z" fill={c} />, 2: <path d="M29 46c0-20 12-26 21-26s21 6 21 26c-6-12-30-14-42 0z" fill={c} />, 3: <path d="M29 42c-2-18 12-26 25-24 14 2 20 12 17 24-2-8-6-11-12-12-10-1-24 0-30 12z" fill={c} />,
  4: <><path d="M28 38c0-16 10-23 22-23s22 7 22 23z" fill="#ffc94a" /><path d="M26 36h48c6 0 12 3 14 6H26z" fill="#e0a21d" /></>, 5: <path d="M29 42c0-16 10-22 21-22s21 6 21 22c-8-9-12-12-21-12s-13 3-21 12z" fill={c} />, 6: <path d="M28 42c-2-24 14-26 22-26s26 2 22 26l-6-10-7 6-9-7-8 7-7-6z" fill={c} />,
  7: <path d="M42 34 38 8l8 8 4-12 5 12 8-7-5 25z" fill={c} />, 8: <><path d="M28 50c-3-8-2-12 1-15l3 9zM72 50c3-8 2-12-1-15l-3 9z" fill={c} /><path d="M40 58c4-4 16-4 20 0-5-1-15-1-20 0z" fill={c} /></>, 9: <path d="M29 48c0-20 9-28 21-28s21 8 21 28c-3-10-10-18-21-20-10 2-18 10-21 20z" fill={c} />, 10: <path d="M28 40c2-18 42-18 44 0-6-3-8-8-14-8s-6 4-12 4-12 0-18 4z" fill={c} />, 11: <path d="M29 42c1-16 10-22 21-22s20 6 21 22c-6-8-13-11-21-11s-15 3-21 11z" fill={c} />,
} as any)[h];
const acc = (x: number, k: string) => ({
  1: <><circle cx="29" cy="58" r="3.4" fill="#ffc94a" /><circle cx="71" cy="58" r="3.4" fill="#ffc94a" /></>, 2: <path d="M31 43h38l-3 9c-2 4-12 4-14-2h-4c-2 6-12 6-14 2z" fill="#0c0c22" />,
  3: <><path d="m40 41 2.4 4.6 5.2.7-3.8 3.6.9 5.1L40 52.600l-4.700 2.400.9-5.100-3.800-3.600 5.200-.7zM60 41l2.400 4.600 5.200.7-3.800 3.600.9 5.100-4.700-2.400-4.700 2.400.9-5.100-3.800-3.600 5.200-.7z" fill="#ff3da5" stroke="#fff" strokeWidth="1.400" /></>,
  4: <><path d="M27 48C24 8 76 8 73 48" fill="none" stroke="#f4f1ff" strokeWidth="5" /><rect x="21" y="41" width="10" height="18" rx="5" fill="#ff3da5" /><rect x="69" y="41" width="10" height="18" rx="5" fill="#ff3da5" /></>, 5: <><path d="m50 82-11-6v13zM50 82l11-6v13z" fill="#fff" /><circle cx="50" cy="82" r="3" fill="#ffc94a" /></>,
} as any)[x] || null;
export function Avatar({ i, size = 56, ring, className = '' }: { i: number; size?: number | string; ring?: string; className?: string }) {
  const a = AVATARS[((i % 12) + 12) % 12];
  return (
    <svg viewBox="0 0 100 100" style={{ width: size, height: size, boxShadow: ring ? `0 0 0 3px ${ring}, 0 0 22px -2px ${ring}` : undefined }} className={'avatar ' + className} aria-hidden="true">
      <rect width="100" height="100" fill={a.bg} /><path d="M50 0 8 100h84z" fill="#fff" opacity=".13" />
      {back(a.h, a.hair)}<path d="M12 104c0-22 18-28 38-28s38 6 38 28z" fill={a.cloth} /><path d="M41 66h18v13c-4 6-14 6-18 0z" fill={a.skin} /><path d="M41 70c5 5 13 5 18 0v4c-5 5-13 5-18 0z" fill="#000" opacity=".16" />
      <ellipse cx="50" cy="48" rx="21" ry="24" fill={a.skin} />
      {a.x !== 2 && a.x !== 3 && <><ellipse cx="42" cy="47" rx="2.700" ry="3.300" fill="#160f2b" /><ellipse cx="58" cy="47" rx="2.700" ry="3.300" fill="#160f2b" /><path d="M37 41c3-2.500 6-2.500 9 0M54 41c3-2.500 6-2.500 9 0" stroke="#160f2b" strokeWidth="1.800" fill="none" strokeLinecap="round" /></>}
      {a.m === 0 && <path d="M41 58c5 7 13 7 18 0z" fill="#7a1230" />}{a.m === 1 && <><ellipse cx="50" cy="61" rx="6" ry="6.500" fill="#7a1230" /><path d="M45.500 64.500c2-2 7-2 9 0-1 3.500-8 3.500-9 0z" fill="#ff6c86" /></>}{a.m === 2 && <><path d="M40 57c6 3 14 3 20 0-2 10-18 10-20 0z" fill="#7a1230" /><path d="M42 58.300c5 2 11 2 16 0v2c-5 1.500-11 1.500-16 0z" fill="#fff" /></>}
      {front(a.h, a.hair)}{acc(a.x, a.cloth)}
    </svg>
  );
}
