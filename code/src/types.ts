export type Word = [number, number, string]; // début, fin, texte
export type Line = { s: number; w: Word[] };
export type Section = { kind: string; t: number; repeat: boolean };
export type CutDef = { level: number; start: number; n: number; at?: number };
export type Song = {
  id: string; title: string; artist: string; cat: string; year: string; credit: string; diff: number; lang: string;
  bpm: number; beats: number; t0: number; dur: number; sections: Section[]; lines: Line[];
  custom?: boolean; cuts?: CutDef[]; audio?: Blob; created?: number;
};
export type Cut = { start: number; n: number; at: number };
export type Member = { name: string; avatar: number };
export type JokerId = 'lettres' | 'mot' | 'trois' | 'replay' | 'aide';
export type Side = { id: number; name: string; color: string; members: Member[]; score: number; streak: number; best: number; correct: number; total: number; perfects: number; time: number; jokers: Record<JokerId, boolean> };
export type Dz = { id: string; title: string; cover: string; n: number };
export type Mode = 'rapide' | 'solo' | 'multi' | 'soiree' | 'entrainement';
export type Format = 'tour' | 'duel' | 'buzzer';
export type Turn = { kind: 'tour' | 'duel' | 'buzzer' | 'finale' | 'departage'; side: number; member: number; level: number; round: number; duel?: string; second?: boolean; among?: number[]; songId?: string; cut?: Cut; challenge?: string; done?: TurnResult };
export type TurnResult = { side: number; correct: number; total: number; perfect: boolean; points: number; jokers: number; ms: number; abandoned?: boolean; bonus?: number };
export type Game = { id: string; mode: Mode; format: Format; teams: boolean; sides: Side[]; turns: Turn[]; idx: number; rounds: number; lives: number; level: number | 'auto'; used: string[]; started: number; over?: boolean; tiebreaks: number; finale: boolean; venue: number; dz?: Dz };
export type Settings = { music: number; sfx: number; mic: boolean; textSize: number; timer: number; level: number | 'auto'; anim: boolean; daltonien: boolean; tolerance: 'souple' | 'stricte'; offset: number; ambiance: boolean };
export type Rec = { id: string; date: number; game: string; mode: Mode; kind: string; player: string; avatar: number; song: string; title: string; cat: string; level: number; correct: number; total: number; perfect: boolean; points: number; jokers: number };
export type GameRec = { id: string; date: number; mode: Mode; format: Format; teams: boolean; results: { name: string; avatar: number; color: string; score: number; rank: number; members: Member[] }[]; completed: boolean; dz?: string };
export type Badge = { id: string; player: string; date: number };
