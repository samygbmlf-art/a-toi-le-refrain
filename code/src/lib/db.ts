import type { Badge, Game, GameRec, Rec, Settings, Song, Member } from '../types';
const NAME = 'a-toi-le-refrain', V = 1, STORES = ['kv', 'recs', 'games', 'songs', 'badges'] as const;
type Store = (typeof STORES)[number];
let dbp: Promise<IDBDatabase | null> | null = null;
export let persistent = true;
const mem: Record<Store, Map<string, any>> = { kv: new Map(), recs: new Map(), games: new Map(), songs: new Map(), badges: new Map() };
function open(): Promise<IDBDatabase | null> {
  return (dbp ??= new Promise(res => {
    try {
      const r = indexedDB.open(NAME, V);
      r.onupgradeneeded = () => STORES.forEach(s => r.result.objectStoreNames.contains(s) || r.result.createObjectStore(s));
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
      r.onerror = () => { persistent = false; res(null); };
      r.onblocked = () => { persistent = false; res(null); };
    } catch { persistent = false; res(null); }
  }));
}
async function run<T>(s: Store, m: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest, fb: () => T): Promise<T> {
  const db = await open(); if (!db) return fb();
  return new Promise((res, rej) => {
    const tx = db.transaction(s, m), q = f(tx.objectStore(s));
    if (m === 'readonly') q.onsuccess = () => res(q.result); else tx.oncomplete = () => res(q.result);
    tx.onerror = tx.onabort = () => rej(tx.error || q.error || new Error('Écriture refusée'));
  });
}
export const get = <T>(s: Store, k: string) => run<T>(s, 'readonly', o => o.get(k), () => mem[s].get(k));
export const put = (s: Store, k: string, v: any) => run<any>(s, 'readwrite', o => o.put(v, k), () => mem[s].set(k, v));
export const del = (s: Store, k: string) => run<any>(s, 'readwrite', o => o.delete(k), () => mem[s].delete(k));
export const all = <T>(s: Store) => run<T[]>(s, 'readonly', o => o.getAll(), () => [...mem[s].values()]);
export const clear = (s: Store) => run<any>(s, 'readwrite', o => o.clear(), () => mem[s].clear());

export const DEFAULTS: Settings = { music: .85, sfx: .8, mic: true, textSize: 1, timer: 45, level: 'auto', anim: true, daltonien: false, tolerance: 'souple', offset: 0, ambiance: true };
type Data = { ready: boolean; settings: Settings; favs: string[]; recs: Rec[]; games: GameRec[]; songs: Song[]; badges: Badge[]; current: Game | null; people: Member[] };
let data: Data = { ready: false, settings: { ...DEFAULTS }, favs: [], recs: [], games: [], songs: [], badges: [], current: null, people: [] };
const subs = new Set<() => void>();
export const store = {
  get: () => data,
  sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  set(p: Partial<Data>) { data = { ...data, ...p }; subs.forEach(f => f()); },
  async load() {
    try {
      const [settings, favs, current, people, recs, games, songs, badges] = await Promise.all([get<any>('kv', 'settings'), get<any>('kv', 'favs'), get<any>('kv', 'current'), get<any>('kv', 'people'), all<Rec>('recs'), all<GameRec>('games'), all<Song>('songs'), all<Badge>('badges')]);
      const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      store.set({ ready: true, settings: { ...DEFAULTS, anim: !calm, ...settings }, favs: favs || [], current: current || null, people: people || [], recs, games, songs, badges });
    } catch (e) { console.error(e); store.set({ ready: true }); }
  },
  settings(p: Partial<Settings>) { store.set({ settings: { ...data.settings, ...p } }); put('kv', 'settings', data.settings).catch(console.error); },
  fav(id: string) { const favs = data.favs.includes(id) ? data.favs.filter(x => x !== id) : [...data.favs, id]; store.set({ favs }); put('kv', 'favs', favs).catch(console.error); },
  current(g: Game | null) { store.set({ current: g }); (g ? put('kv', 'current', JSON.parse(JSON.stringify(g))) : del('kv', 'current')).catch(console.error); },
  people(list: Member[]) {
    const m = new Map(data.people.map(p => [p.name.toLowerCase(), p])); list.forEach(p => { m.delete(p.name.toLowerCase()); m.set(p.name.toLowerCase(), p); });
    const people = [...m.values()].slice(-24); store.set({ people }); put('kv', 'people', people).catch(console.error);
  },
  rec(r: Rec) { store.set({ recs: [...data.recs, r] }); put('recs', r.id, r).catch(console.error); },
  game(g: GameRec) { store.set({ games: [...data.games.filter(x => x.id !== g.id), g] }); put('games', g.id, g).catch(console.error); },
  badge(b: Badge) { store.set({ badges: [...data.badges, b] }); put('badges', b.id + '|' + b.player, b).catch(console.error); },
  async song(s: Song) { await put('songs', s.id, s); store.set({ songs: [...data.songs.filter(x => x.id !== s.id), s] }); },
  async delSong(id: string) { await del('songs', id); store.set({ songs: data.songs.filter(x => x.id !== id), favs: data.favs.filter(x => x !== id) }); put('kv', 'favs', data.favs); },
  async reset(withSongs: boolean) {
    await Promise.all([clear('kv'), clear('recs'), clear('games'), clear('badges'), ...(withSongs ? [clear('songs')] : [])]);
    store.set({ settings: { ...DEFAULTS }, favs: [], recs: [], games: [], badges: [], current: null, people: [], ...(withSongs ? { songs: [] } : {}) });
  },
};
