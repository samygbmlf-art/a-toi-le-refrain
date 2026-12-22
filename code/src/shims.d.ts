// Déclarations minimales : l'application se compile sans @types/react.
declare module 'react' {
  export type Ref<T> = { current: T };
  export function useState<T = any>(i?: T | (() => T)): [T, (v: T | ((p: T) => T)) => void];
  export function useEffect(f: () => any, d?: any[]): void;
  export function useLayoutEffect(f: () => any, d?: any[]): void;
  export function useRef<T = any>(i?: T): Ref<T>;
  export function useMemo<T>(f: () => T, d: any[]): T;
  export function useCallback<T>(f: T, d: any[]): T;
  export function useSyncExternalStore<T>(s: (cb: () => void) => () => void, g: () => T): T;
  export const Fragment: any; export const StrictMode: any; export const memo: <T>(c: T) => T;
  export class Component<P = any, S = any> { props: P; state: S; setState(s: any): void; constructor(p: P) }
}
declare module 'react/jsx-runtime' { export const jsx: any; export const jsxs: any; export const Fragment: any }
declare module 'react-dom/client' { export function createRoot(el: any): { render(x: any): void } }
declare module 'react-icons/lu';
declare namespace JSX { interface IntrinsicElements { [k: string]: any } interface ElementChildrenAttribute { children: {} } interface IntrinsicAttributes { key?: any } type Element = any; type ElementType = any }
interface Window { __ASSETS__?: Record<string, string>; SpeechRecognition?: any; webkitSpeechRecognition?: any; claude?: any; __jeu?: any }
