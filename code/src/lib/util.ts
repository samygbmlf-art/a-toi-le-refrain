export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const nf = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const pl = (n: number, s: string, p = s + 's') => `${nf(n)} ${n > 1 ? p : s}`;
export const dateFr = (d: number) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
