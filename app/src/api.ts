import { coffre } from './coffre';
import { API } from './config';

export type Segment = [number, number, number];
export interface VersetMinute { n: number; de: number; a: number; mots: Segment[] }
export interface Recitation { audio: string; versets: VersetMinute[] }
export interface Textes { phonetique: string[][]; fr: string[]; notesFr: string[]; en: string[]; notesEn: string[]; versions: { fr: string; en: string } }

const JOUR = 86_400_000;

/** Lit l'API en gardant une copie locale, rafraîchie chaque jour quand il y a du réseau. */
async function lire<T>(chemin: string): Promise<T> {
  const garde = await coffre.lire<{ le: number; v: T }>('api', chemin).catch(() => undefined);
  if (garde && Date.now() - garde.le < JOUR) return garde.v;
  try {
    const r = await fetch(API + chemin, { signal: AbortSignal.timeout(garde ? 6000 : 30_000) });
    if (!r.ok) throw new Error(`Réponse ${r.status}`);
    const v = (await r.json()) as T;
    coffre.ecrire('api', chemin, { le: Date.now(), v }).catch(() => {});
    return v;
  } catch (e) {
    if (garde) return garde.v;
    throw e;
  }
}
export const lireRecitation = (cle: string, sourate: number) => lire<Recitation>(`/api/recitations/${cle}/${sourate}`);
export const lireTextes = (sourate: number) => lire<Textes>(`/api/textes/${sourate}`);
