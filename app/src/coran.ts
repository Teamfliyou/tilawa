import adresse from '../../donnees/coran-arabe.json?url';

export interface Sourate { numero: number; arabe: string; translitteration: string; francais: string; type: string; versets: string[] }
export let CORAN: Sourate[] = [];

export async function chargerCoran() {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error('Texte du Coran introuvable');
  CORAN = ((await r.json()) as { sourates: Sourate[] }).sourates;
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9\u0621-\u064a]/g, '');
export const horloge = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(Math.floor(s % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
export const chiffresArabes = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
