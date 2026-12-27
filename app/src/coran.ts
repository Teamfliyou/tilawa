import adresse from '../../donnees/coran-arabe.json?url';

export interface Sourate { numero: number; arabe: string; translitteration: string; francais: string; type: string; versets: string[] }
export let CORAN: Sourate[] = [];

export async function chargerCoran() {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error('Texte du Coran introuvable');
  CORAN = ((await r.json()) as { sourates: Sourate[] }).sourates;
}

/** Premier verset de chaque juz : [sourate, verset]. */
const DEBUTS_JUZ: [number, number][] = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];
export interface Passage { sourate: number; de: number; a: number }
/** Les sourates d'un juz (1 à 30), avec le premier et le dernier verset qui en font partie. */
export function passagesDuJuz(juz: number): Passage[] {
  const [s1, v1] = DEBUTS_JUZ[juz - 1]!, [s2, v2] = DEBUTS_JUZ[juz] ?? [115, 1];
  return CORAN.filter((s) => s.numero >= s1 && (s.numero < s2 || (s.numero === s2 && v2 > 1)))
    .map((s) => ({ sourate: s.numero, de: s.numero === s1 ? v1 : 1, a: s.numero === s2 ? v2 - 1 : s.versets.length }));
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9\u0621-\u064a]/g, '');
export const horloge = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(Math.floor(s % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
export const chiffresArabes = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
