import { useSyncExternalStore } from 'react';
import type { Textes } from './api';
import { QARIS } from './qaris';

export type Ecran = 'qari' | 'telechargement' | 'sourates' | 'lecteur' | 'plus';
export type Langue = 'ar' | 'ph' | 'fr' | 'en';
export type Panneau = '' | 'fond' | 'titres' | 'lumiere';
export interface Reglages {
  decor: string; effets: 'off' | 'doux' | 'vif'; assombrir: number; langues: Langue[]; taille: number; place: 'centre' | 'bas';
  lumiere: 'mot' | 'verset' | 'off'; teinte: number; halo: number; vitesse: number;
}
/** `n` vaut 0 pour la basmala récitée avant la sourate. Temps en secondes. */
export interface Verset { n: number; ar: string[]; de: number; a: number; mots: [number, number][] | null }
export interface Position { sourate: number; verset: number }

export interface Etat {
  ecran: Ecran; qari: string; favoris: number[]; reglages: Reglages; position: Position | null; modifieLe: number;
  sourate: number; versets: Verset[]; textes: Textes | null;
  joue: boolean; charge: boolean; erreur: string; repete: boolean;
  i: number; mot: number; temps: number; duree: number;
  panneau: Panneau; epure: boolean; perso: { url: string; video: boolean } | null;
  extrait: { cle: string; mot: number; v: number; part: number; versets: Verset[] } | null;
  locaux: Record<string, number>;
  tel: { cle: string; actif: boolean; sourate: number; part: number; file: number[]; erreur: string } | null;
  compte: { email: string } | null; synchro: '' | 'encours' | 'ok' | 'erreur'; nouveauMotDePasse: boolean;
  maj: (() => void) | null;
  /** Un APK plus récent existe : `annonce` montre le bandeau, `dispo` seulement la section des réglages. */
  apk: '' | 'dispo' | 'annonce';
}

export const REGLAGES: Reglages = { decor: 'nuit', effets: 'doux', assombrir: 30, langues: ['ar', 'fr'], taille: 100, place: 'centre', lumiere: 'mot', teinte: 0, halo: 70, vitesse: 1 };
const CLE = 'tilawa';

const nombre = (v: unknown, min: number, max: number, defaut: number) => (typeof v === 'number' && v >= min && v <= max ? v : defaut);
/** Remet d'aplomb des réglages venus du stockage ou de la base. */
export function validerReglages(x: unknown): Reglages {
  const r = (x && typeof x === 'object' ? x : {}) as Partial<Reglages>;
  const langues = Array.isArray(r.langues) ? r.langues.filter((l) => ['ar', 'ph', 'fr', 'en'].includes(l)) : [];
  return {
    decor: ['nuit', 'ocean', 'dunes', 'brume', 'pluie', 'zellige', 'perso'].includes(r.decor ?? '') ? r.decor! : 'nuit',
    effets: r.effets === 'off' || r.effets === 'vif' ? r.effets : 'doux',
    assombrir: nombre(r.assombrir, 0, 80, 30), langues: langues.length ? langues : ['ar', 'fr'], taille: nombre(r.taille, 70, 140, 100),
    place: r.place === 'bas' ? 'bas' : 'centre', lumiere: r.lumiere === 'verset' || r.lumiere === 'off' ? r.lumiere : 'mot',
    teinte: Math.round(nombre(r.teinte, 0, 3, 0)), halo: nombre(r.halo, 0, 100, 70), vitesse: nombre(r.vitesse, 0.5, 2, 1),
  };
}
export const validerFavoris = (x: unknown): number[] => (Array.isArray(x) ? [...new Set(x.filter((n) => Number.isInteger(n) && n >= 1 && n <= 114))] : []);
export function validerPosition(x: unknown): Position | null {
  const p = x as Position | null;
  return p && Number.isInteger(p.sourate) && p.sourate >= 1 && p.sourate <= 114 && Number.isInteger(p.verset) && p.verset >= 0 ? { sourate: p.sourate, verset: p.verset } : null;
}

function memoire() { try { return JSON.parse(localStorage.getItem(CLE) ?? '{}') as Record<string, unknown>; } catch { return {}; } }
const m = memoire();
const position = validerPosition(m.position);

let etat: Etat = {
  ecran: m.qari ? 'sourates' : 'qari', qari: QARIS.some((q) => q.cle === m.qari) ? (m.qari as string) : QARIS[0]!.cle,
  favoris: validerFavoris(m.favoris), reglages: validerReglages(m.reglages), position, modifieLe: Number(m.modifieLe) || 0,
  sourate: position?.sourate ?? 1, versets: [], textes: null, joue: false, charge: false, erreur: '', repete: false, i: 0, mot: -1, temps: 0, duree: 0,
  panneau: '', epure: false, perso: null, extrait: null, locaux: {}, tel: null, compte: null, synchro: '', nouveauMotDePasse: false, maj: null, apk: '',
};
const abonnes = new Set<() => void>();
export const lireEtat = () => etat;
export const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };

const GARDES = ['favoris', 'reglages', 'position', 'qari'] as const;
let choisi = !!m.qari;
export function changer(p: Partial<Etat>, venuDuCompte = false) {
  etat = { ...etat, ...p };
  if (GARDES.some((k) => k in p)) {
    if ('position' in p || 'favoris' in p || 'reglages' in p) if (!venuDuCompte) etat.modifieLe = Date.now();
    sauver();
  }
  abonnes.forEach((f) => f());
}
function sauver() {
  const { favoris, reglages, position, modifieLe, qari } = etat;
  try { localStorage.setItem(CLE, JSON.stringify({ favoris, reglages, position, modifieLe, ...(choisi ? { qari } : {}) })); } catch { /* stockage plein ou bloqué */ }
}
/** Le qari n'est retenu qu'après validation, pour revoir l'accueil tant qu'on n'a pas choisi. */
export const validerQari = () => { choisi = true; sauver(); };
export const regler = (r: Partial<Reglages>) => changer({ reglages: { ...etat.reglages, ...r } });
export const useEtat = () => useSyncExternalStore(abonner, lireEtat);

// Navigation : le bouton retour (navigateur ou Android) ramène à l'écran précédent.
export function aller(ecran: Ecran) {
  if (ecran === etat.ecran) return;
  history.pushState({ ecran }, '');
  changer({ ecran, panneau: '', epure: false });
}
history.replaceState({ ecran: etat.ecran }, '', location.pathname + location.search + location.hash);
addEventListener('popstate', (e) => {
  const s = e.state as { ecran?: Ecran } | null;
  if (s?.ecran) changer({ ecran: s.ecran, panneau: '', epure: false });
});
