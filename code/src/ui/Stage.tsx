import { useEffect, useRef } from 'react';
import { audio } from '../lib/audio';
import { store } from '../lib/db';
export type Mood = 'rideau' | 'menu' | 'loge' | 'chant' | 'coupure' | 'reponse' | 'suspense' | 'victoire' | 'echec' | 'finale' | 'podium';
const M: Record<Mood, { cols: string[]; beam: number; wall: number; speed: number; crowd: number; spot: number; conv: number; night: number }> = {
  rideau: { cols: ['#5b2be0', '#ff3da5'], beam: .25, wall: .15, speed: .3, crowd: .5, spot: .6, conv: .7, night: .3 },
  menu: { cols: ['#7a3cff', '#ff3da5', '#35b8ff', '#ffc94a'], beam: .6, wall: .55, speed: .55, crowd: .8, spot: .25, conv: 0, night: 0 },
  loge: { cols: ['#5b2be0', '#3558ff', '#7a3cff'], beam: .36, wall: .3, speed: .3, crowd: .35, spot: 0, conv: 0, night: .25 },
  chant: { cols: ['#7a3cff', '#ff3da5', '#35e0ff'], beam: .75, wall: .9, speed: 1, crowd: 1, spot: .25, conv: 0, night: 0 },
  coupure: { cols: ['#fff'], beam: 0, wall: .02, speed: 0, crowd: .1, spot: 1.1, conv: 1, night: .75 },
  reponse: { cols: ['#3d49ff', '#5b2be0'], beam: .28, wall: .1, speed: .18, crowd: .25, spot: .75, conv: .8, night: .45 },
  suspense: { cols: ['#ff2d55', '#7a1cff'], beam: .7, wall: .18, speed: .35, crowd: .3, spot: .6, conv: 1, night: .5 },
  victoire: { cols: ['#ffc94a', '#fff1c0', '#ff3da5', '#ffd76a'], beam: 1.05, wall: 1, speed: 2.1, crowd: 1.5, spot: .4, conv: 0, night: 0 },
  echec: { cols: ['#2b4bff', '#24338f'], beam: .3, wall: .08, speed: .12, crowd: .2, spot: .35, conv: .5, night: .5 },
  finale: { cols: ['#ffc94a', '#ffffff', '#ff8a3d', '#ffc94a'], beam: .95, wall: .95, speed: 1.1, crowd: 1.25, spot: .4, conv: 0, night: 0 },
  podium: { cols: ['#ffc94a', '#ff3da5', '#7a3cff', '#fff1c0'], beam: .95, wall: .85, speed: 1.1, crowd: 1.4, spot: .5, conv: .15, night: 0 },
};
const rgb = (h: string) => { h = h.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const stage = {
  mood: 'rideau' as Mood, tint: null as string | null, venue: 2, flash: 0, bpm: 112, confetti: [] as any[],
  set(m: Mood, o: { tint?: string | null; venue?: number; bpm?: number } = {}) { this.mood = m; if ('tint' in o) this.tint = o.tint!; if (o.venue !== undefined) this.venue = o.venue; if (o.bpm) this.bpm = o.bpm; },
  hit(v = 1) { this.flash = v; },
  burst(n = 160, gold = false) {
    if (!store.get().settings.anim) n = Math.min(n, 0); const c = gold ? ['#ffc94a', '#fff1c0', '#f0a51e', '#fff'] : ['#ffc94a', '#ff3da5', '#35e0ff', '#7a3cff', '#fff', '#8dff7a'];
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.confetti.push({ x: s > 0 ? -.02 : 1.02, y: .72 + Math.random() * .15, vx: s * (.25 + Math.random() * .85), vy: -(.75 + Math.random() * .95), r: Math.random() * 6.3, vr: (Math.random() - .5) * 14, w: 6 + Math.random() * 8, h: 4 + Math.random() * 9, c: c[i % c.length], l: 0, k: Math.random() * 6 }); }
    if (this.confetti.length > 600) this.confetti.splice(0, this.confetti.length - 600);
  },
};
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
export function Stage() {
  const ref = useRef<any>(null), cf = useRef<any>(null);
  useEffect(() => {
    const cv = ref.current as HTMLCanvasElement, g = cv.getContext('2d', { alpha: false })!, fv = cf.current as HTMLCanvasElement, fg = fv.getContext('2d')!; let W = 0, H = 0, S = 1, id = 0, last = 0, T = 0, beatT = 0, slow = 0, q = 1;
    let glow: HTMLCanvasElement[] = [], rows: { c: HTMLCanvasElement; y: number; k: number }[] = [], cur = { ...M.rideau, rgb: [rgb('#5b2be0'), rgb('#ff3da5'), rgb('#5b2be0'), rgb('#ff3da5')] };
    const seed = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]), lv = new Float32Array(48);
    function beamSprite() { // faisceau blanc, teinté ensuite
      const c = mk(128, 512), x = c.getContext('2d')!, im = x.createImageData(128, 512); for (let j = 0; j < 512; j++) { const v = j / 511, half = 5 + v * 56, f = (1 - v) ** 1.35 * (v < .02 ? v / .02 : 1); for (let i = 0; i < 128; i++) { const d = Math.abs(i - 63.5) / half, a = d < 1 ? (1 - d * d) ** 1.6 * f : 0, o = (j * 128 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a * 255; } } x.putImageData(im, 0, 0); return c;
    }
    const white = beamSprite(); const tint = (col: number[]) => { const c = mk(128, 512), x = c.getContext('2d')!; x.drawImage(white, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${col.map(Math.round)})`; x.fillRect(0, 0, 128, 512); return c; }; let tintKey = '';
    function crowdRow(w: number, size: number, col: string, rim: string, s0: number) { const c = mk(w, size * 4.4), x = c.getContext('2d')!; x.fillStyle = col; let p = -size; let r = s0; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; while (p < w + size) { const y = size * (2.5 + rnd() * .35), h = size * (.36 + rnd() * .08); x.fillStyle = rim; x.beginPath(); x.arc(p, y - size * .05, h, 0, 7); x.fill(); x.beginPath(); x.ellipse(p, y + size * 1.1, size * .72, size * .85, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(p, y, h, 0, 7); x.fill(); x.beginPath(); x.ellipse(p, y + size * 1.15, size * .72, size * .85, 0, 0, 7); x.fill(); if (rnd() > .52) { x.lineWidth = size * .2; x.strokeStyle = col; x.lineCap = 'round'; const a = (rnd() - .5) * .7; const sx = p + (rnd() > .5 ? 1 : -1) * size * .5; x.beginPath(); x.moveTo(sx, y + size * .7); x.lineTo(sx + a * size, y - size * (.75 + rnd() * .5)); x.stroke(); if (rnd() > .45) { const lx = sx + a * size, ly = y - size * 1.2; const k = ['#ff3da5', '#35e0ff', '#ffc94a', '#b48bff'][(rnd() * 4) | 0]; x.save(); x.shadowColor = k; x.shadowBlur = size * .5; x.strokeStyle = k; x.lineWidth = size * .1; x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + a * size * .6, ly - size * .55); x.stroke(); x.restore(); } } p += size * (1.05 + rnd() * .5); } return c; }
    function size() {
      S = Math.min(1.25, devicePixelRatio || 1) * q; const w = innerWidth, h = innerHeight; if (w * h * S * S > 1.7e6) S = Math.sqrt(1.7e6 / (w * h)); W = cv.width = Math.round(w * S); H = cv.height = Math.round(h * S); fv.width = Math.round(w * Math.min(1.5, devicePixelRatio || 1)); fv.height = Math.round(h * Math.min(1.5, devicePixelRatio || 1));
      const u = Math.max(16, Math.min(W, H) * .052); rows = [['#1a1160', '#5a3fd0', .8], ['#0f0a40', '#4a2fb8', 1.05], ['#060424', '#3a2196', 1.4]].map(([c, r, k]: any, i) => ({ c: crowdRow(W * 1.1, u * k, c, r, 77 + i * 991), y: H - u * [4.1, 4, 4.3][i], k: k * u }));
    }
    size(); addEventListener('resize', size);
    function frame(now: number) {
      id = requestAnimationFrame(frame); const set = store.get().settings, calm = !set.anim; if (document.hidden) return; const dt = Math.min(.05, (now - last) / 1000 || .016); if (calm && now - last < 90) return; last = now;
      if (!calm && dt > .034) { if (++slow > 50 && q > .5) { q *= .75; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
      const m = M[stage.mood], e = 1 - Math.exp(-dt * (stage.mood === 'coupure' ? 14 : 3.2)); for (const k of ['beam', 'wall', 'speed', 'crowd', 'spot', 'conv', 'night'] as const) cur[k] += (m[k] - cur[k]) * e;
      const cols = stage.tint && stage.mood === 'chant' ? [stage.tint, '#7a3cff', stage.tint, '#ffffff'] : m.cols; for (let i = 0; i < 4; i++) { const t = rgb(cols[i % cols.length]); cur.rgb[i] = cur.rgb[i].map((v, j) => v + (t[j] - v) * e); }
      const key = cur.rgb.map(c => c.map(v => Math.round(v / 6)).join()).join('|'); if (key !== tintKey) { tintKey = key; glow = cur.rgb.map(tint); }
      T += dt * (calm ? .12 : cur.speed); const bpm = audio.playing && audio.song ? audio.song.bpm : stage.bpm, bt = audio.playing && audio.song ? ((audio.time() - audio.song.t0) * bpm) / 60 : (beatT += dt * bpm / 60), pulse = calm ? .4 : Math.max(0, 1 - (((bt % 1) + 1) % 1) * 1.7) ** 1.5;
      const sp = audio.spectrum(); for (let i = 0; i < 48; i++) lv[i] += (sp[1 + ((i * .8) | 0)] / 255 - lv[i]) * .35; stage.flash *= Math.exp(-dt * 4);
      // fond
      const c0 = cur.rgb[0], c1 = cur.rgb[1], hor = H * .74; const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#060421'); bg.addColorStop(.45, `rgb(${10 + c0[0] * .1 * cur.wall},${7 + c0[1] * .07},${44 + c0[2] * .13})`); bg.addColorStop(.74, `rgb(${18 + c1[0] * .17 * cur.wall},${8 + c1[1] * .05},${58 + c1[2] * .13})`); bg.addColorStop(.745, '#0a0630'); bg.addColorStop(1, '#04021a'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // mur de LED en arc, réactif au son
      g.globalCompositeOperation = 'lighter'; const N = W > H ? 48 : 26, cw = W / N, rowsN = 15, rh = (hor * .74) / rowsN;
      for (let i = 0; i < N; i++) { const d = Math.abs(i - (N - 1) / 2) / (N / 2), v = Math.max(lv[Math.min(47, (d * 34) | 0)], .1 + .1 * Math.sin(T * 2 + i * .7)) * cur.wall, top = hor - rh * .4 + d * d * H * .015, n = Math.round(v * rowsN * (1.05 - d * .3)); const c = cur.rgb[(d * 2.4) | 0]; for (let j = 0; j < n; j++) { g.globalAlpha = .34 * (1 - j / (rowsN * 1.25)) * (.55 + .45 * pulse); g.fillStyle = `rgb(${c.map(x => x | 0)})`; g.fillRect(i * cw + cw * .14, top - (j + 1) * rh + rh * .3, cw * .72, rh * .5); } }
      // arches de scène
      for (let k = 0; k < 3; k++) { g.globalAlpha = (.24 + .3 * pulse * (k === 1 ? 1 : .5)) * Math.min(1, cur.wall + .25); g.strokeStyle = `rgb(${cur.rgb[k].map(x => x | 0)})`; g.lineWidth = Math.max(1.5, H * .0035); g.beginPath(); g.ellipse(W / 2, hor, W * (.3 + k * .13) + (H > W ? W * .1 : 0), hor * (.62 + k * .15), 0, Math.PI, 0); g.stroke(); }
      // sol : reflets
      g.globalAlpha = .5 * cur.beam + .12; const fl = g.createRadialGradient(W / 2, hor, 0, W / 2, hor, W * .62); fl.addColorStop(0, `rgba(${cur.rgb[1].map(x => x | 0)},.55)`); fl.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, hor); g.scale(1, .2); g.translate(0, -hor); g.fillStyle = fl; g.fillRect(0, hor - W, W, W * 2); g.restore();
      // projecteurs
      const nb = W > H ? 10 : 7, len = H * 1.02; for (let i = 0; i < nb; i++) { const u = (i + .5) / nb, x = W * u, sw = Math.sin(T * (.7 + (i % 3) * .17) + i * 1.3) * .5 + Math.sin(T * .37 + i) * .16, aim = Math.atan2(x - W / 2, hor * .95), a = sw * (1 - cur.conv) + aim * cur.conv; g.globalAlpha = Math.min(1, cur.beam * (.42 + .3 * pulse * (i % 2 ? 1 : .55) + stage.flash * .4)); g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, H * .028); const bw = Math.min(W, H * 1.2) * .3; g.drawImage(glow[i % 4] || white, -bw / 2, 0, bw, len); }
      for (let s = 0; s < 2; s++) for (let i = 0; i < 2; i++) { const x = s ? W * 1.01 : -W * .01, a = (s ? 1 : -1) * (2.25 + .22 * Math.sin(T * .8 + i * 2 + s)) ; g.globalAlpha = cur.beam * .3 * (1 - cur.conv * .7); g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, hor * (.96 - i * .08)); const bw = H * .22; g.drawImage(glow[(i + s + 1) % 4] || white, -bw / 2, 0, bw, H * .95); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (cur.spot > .02) { const bw = Math.min(W * .95, H * .75); g.globalAlpha = Math.min(1, cur.spot * .62); g.drawImage(white, W / 2 - bw / 2, -H * .03, bw, H * 1.02); g.globalAlpha = cur.spot * .3; const el = g.createRadialGradient(0, 0, 0, 0, 0, bw * .42); el.addColorStop(0, 'rgba(255,244,214,.9)'); el.addColorStop(1, 'rgba(255,244,214,0)'); g.save(); g.translate(W / 2, hor + H * .035); g.scale(1, .16); g.fillStyle = el; g.beginPath(); g.arc(0, 0, bw * .42, 0, 7); g.fill(); g.restore(); }
      // poussière dans la lumière
      g.fillStyle = '#fff'; if (!calm) for (const [a, b, c] of seed) { const x = ((a + T * .012 * (c - .3)) % 1 + 1) % 1, y = ((b - T * .01 * (1 + c)) % 1 + 1) % 1; g.globalAlpha = (.08 + .3 * c * Math.abs(Math.sin(T * 1.3 + a * 40))) * (.4 + cur.beam); const r = (.5 + c * 1.3) * S; g.fillRect(x * W, y * hor, r, r); }
      // gril technique
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.strokeStyle = '#1b1450'; g.lineWidth = Math.max(1, H * .0022); const ty = H * .012, th = H * .018, st = th * 1.5; g.beginPath(); g.moveTo(0, ty); g.lineTo(W, ty); g.moveTo(0, ty + th); g.lineTo(W, ty + th); for (let x = 0, k = 0; x < W; x += st, k++) { g.moveTo(x, k % 2 ? ty : ty + th); g.lineTo(x + st, k % 2 ? ty + th : ty); } g.stroke();
      for (let i = 0; i < nb; i++) { const x = W * (i + .5) / nb, r = H * .009; g.fillStyle = '#0c0830'; g.fillRect(x - r * 1.2, ty + th * .5, r * 2.4, r * 2.2); g.fillStyle = `rgba(${cur.rgb[i % 4].map(v => Math.min(255, v + 90) | 0)},${Math.min(1, cur.beam + .2)})`; g.beginPath(); g.arc(x, ty + th * .5 + r * 2.2, r * .9, 0, 7); g.fill(); }
      if (cur.night > .01) { g.globalAlpha = cur.night * .55; const ng = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .2, W / 2, H * .5, Math.max(W, H) * .75); ng.addColorStop(0, 'rgba(3,2,20,0)'); ng.addColorStop(1, 'rgba(3,2,20,1)'); g.fillStyle = ng; g.fillRect(0, 0, W, H); }
      // public
      const nr = stage.venue < 1 ? 1 : stage.venue < 3 ? 2 : 3; for (let i = 3 - nr; i < 3; i++) { const r = rows[i], ph = (((bt / 2 + i * .13) % 1) + 1) % 1, b = calm ? 0 : Math.abs(Math.sin(ph * Math.PI)) * r.k * .24 * cur.crowd; g.globalAlpha = 1; g.drawImage(r.c, -W * .05 + Math.sin(bt * .4 + i * 2) * r.k * .16 * (calm ? 0 : cur.crowd), r.y - b); }
      if (stage.flash > .02 && !calm) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.45, stage.flash * .4); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
      // confettis, au premier plan
      const P = stage.confetti; if (P.length || (fv as any)._d) { const w = fv.width, h = fv.height, k = Math.min(1.5, devicePixelRatio || 1); fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, w, h); (fv as any)._d = P.length > 0; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l += dt; p.vy += dt * .95; p.vx *= 1 - dt * 1.5; if (p.vy > .32) p.vy = .32; p.x += p.vx * dt + Math.sin(p.l * 3 + p.k) * dt * .05; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y > 1.06 || p.l > 9) { P.splice(i, 1); continue; } fg.setTransform(k * Math.cos(p.r), k * Math.sin(p.r), -k * Math.sin(p.r) * Math.cos(p.l * 7 + p.k), k * Math.cos(p.r) * Math.cos(p.l * 7 + p.k), p.x * w, p.y * h); fg.fillStyle = p.c; fg.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } }
    }
    id = requestAnimationFrame(frame); return () => { cancelAnimationFrame(id); removeEventListener('resize', size); };
  }, []);
  return <><canvas ref={ref} className="stage" aria-hidden="true" /><canvas ref={cf} className="confetti" aria-hidden="true" /></>;
}
