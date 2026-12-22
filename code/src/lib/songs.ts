import raw from '../songs.json';
import type { Song } from '../types';
import { store } from './db';
export const BUILTIN = raw as unknown as Song[];
export const CATS = [
  { id: '80', name: 'Années 80', c: '#ff3da5' }, { id: '90', name: 'Années 90', c: '#35e0ff' }, { id: '2000', name: 'Années 2000', c: '#a77bff' }, { id: '2010', name: 'Années 2010', c: '#ff8a3d' },
  { id: 'recent', name: 'Tubes récents', c: '#5cf0c0' }, { id: 'variete', name: 'Variété française', c: '#ffc94a' }, { id: 'rock', name: 'Rock', c: '#ff4d5e' }, { id: 'rap', name: 'Rap', c: '#8fa0ff' },
  { id: 'classique', name: 'Classiques', c: '#ffe3a1' }, { id: 'inter', name: 'International', c: '#6fc3ff' },
];
export const cat = (id: string) => CATS.find(c => c.id === id) || CATS[5];
export const allSongs = () => [...BUILTIN, ...store.get().songs];
export const songById = (id?: string) => allSongs().find(s => s.id === id);
