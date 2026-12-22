const Rec = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition);
export const speechAvailable = () => !!Rec();
export type Listen = { stop(): void };
const MSG: Record<string, string> = {
  'not-allowed': 'Le micro est bloqué ici. Autorisez-le dans le navigateur, ou répondez au clavier.', 'service-not-allowed': 'La reconnaissance vocale est bloquée ici. Répondez au clavier ou chantez devant l’animateur.',
  'audio-capture': 'Aucun micro détecté. Répondez au clavier ou chantez devant l’animateur.', network: 'La reconnaissance vocale demande une connexion sur ce navigateur. Répondez au clavier ou chantez devant l’animateur.',
  'no-speech': 'Je n’ai rien entendu. Réessayez plus près du micro.', 'language-not-supported': 'Cette langue n’est pas prise en charge par la reconnaissance vocale.',
};
export function listen(lang: string, onText: (t: string, final: boolean) => void, onEnd: (err?: string) => void): Listen {
  const C = Rec(); const r = new C(); let err: string | undefined, done = false; r.lang = lang === 'en' ? 'en-US' : 'fr-FR'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
  r.onresult = (e: any) => { let t = '', f = true; for (let i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript + ' '; f = f && e.results[i].isFinal; } onText(t.trim(), f); };
  r.onerror = (e: any) => { if (e.error !== 'aborted') err = MSG[e.error] || 'La reconnaissance vocale s’est interrompue. Réessayez ou répondez au clavier.'; };
  const end = () => { if (!done) { done = true; onEnd(err); } }; r.onend = end;
  try { r.start(); } catch { err = MSG['not-allowed']; end(); }
  return { stop: () => { try { r.stop(); } catch {} setTimeout(end, 700); } };
}
export async function micLevel(cb: (v: number) => void): Promise<() => void> {
  const st = await navigator.mediaDevices.getUserMedia({ audio: true }); const C = window.AudioContext || (window as any).webkitAudioContext, c = new C(), a = c.createAnalyser(); a.fftSize = 512; c.createMediaStreamSource(st).connect(a); const d = new Uint8Array(512); let id = 0;
  const f = () => { a.getByteTimeDomainData(d); let s = 0; for (const x of d) s += ((x - 128) / 128) ** 2; cb(Math.min(1, Math.sqrt(s / 512) * 4)); id = requestAnimationFrame(f); }; f();
  return () => { cancelAnimationFrame(id); st.getTracks().forEach(t => t.stop()); c.close(); };
}
