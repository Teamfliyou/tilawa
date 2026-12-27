import { MediaSession } from '@capgo/capacitor-media-session';
import { lireRecitation, lireTextes, type Recitation } from './api';
import { NATIF, SITE } from './config';
import { CORAN } from './coran';
import { avancer, nouvelleEcoute, reprendreMesure } from './ecoutes';
import { changer, lireEtat, validerQari, type Verset } from './etat';
import { qariDe } from './qaris';
import { sourceLocale } from './telechargements';

/** Associe le texte arabe au minutage. Sans correspondance exacte des mots, `mots` reste vide : on éclaire le verset entier. */
export function composer(sourate: number, r: Recitation): Verset[] {
  const s = CORAN[sourate - 1]!;
  const vs: Verset[] = [];
  const debut = r.versets[0]?.de ?? 0;
  if (sourate !== 1 && sourate !== 9 && debut > 1500) vs.push({ n: 0, ar: decouper(CORAN[0]!.versets[0]!), de: 0, a: debut / 1000, mots: null });
  for (const v of r.versets) {
    const texte = s.versets[v.n - 1];
    if (!texte) continue;
    const ar = decouper(texte), vus = new Set(v.mots.map((m) => m[0]));
    const juste = v.mots.length > 0 && Math.max(...vus) === ar.length && v.mots.every((m) => m[0] >= 1);
    vs.push({ n: v.n, ar, de: v.de / 1000, a: v.a / 1000, mots: juste ? v.mots.map((m) => [m[0] - 1, m[1] / 1000]) : null });
  }
  return vs;
}
const decouper = (t: string) => t.split(/\s+/).filter(Boolean);

export function situer(vs: Verset[], t: number) {
  let a = 0, b = vs.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (vs[m]!.de <= t) a = m; else b = m - 1; }
  const v = vs[a];
  let mot = -1;
  if (v?.mots) { mot = v.mots[0]![0]; for (const [k, de] of v.mots) { if (de <= t) mot = k; else break; } }
  return { i: a, mot };
}

const son = new Audio();
son.preload = 'auto';
let jeton = 0, urlLocale = '', boucle = 0, chargee = '';

function suivre() {
  cancelAnimationFrame(boucle);
  const e = lireEtat();
  if (!e.versets.length || !son.src) return;
  let t = son.currentTime;
  const cours = e.versets[e.i];
  if (e.repete && e.joue && cours && t >= cours.a - 0.03 && t < cours.a + 1.5) { son.currentTime = cours.de + 0.01; t = cours.de + 0.01; }
  const p = situer(e.versets, t);
  if (p.i !== e.i || p.mot !== e.mot || Math.floor(t * 2) !== Math.floor(e.temps * 2)) {
    const change = p.i !== e.i;
    changer({ ...p, temps: t, ...(change ? { position: { sourate: e.sourate, verset: e.versets[p.i]!.n } } : {}) });
    if (change) annoncer();
  }
  if (!son.paused) boucle = requestAnimationFrame(suivre);
}

son.addEventListener('play', () => { changer({ joue: true }); suivre(); etatMedia(); });
son.addEventListener('timeupdate', () => avancer(son));
son.addEventListener('seeking', () => reprendreMesure(son));
son.addEventListener('pause', () => { avancer(son); changer({ joue: false }); etatMedia(); });
son.addEventListener('waiting', () => changer({ charge: true }));
son.addEventListener('playing', () => changer({ charge: false, erreur: '' }));
son.addEventListener('loadedmetadata', () => { changer({ duree: Number.isFinite(son.duration) ? son.duration : 0 }); });
son.addEventListener('seeked', suivre);
// Écran éteint : requestAnimationFrame s'arrête, timeupdate prend le relais.
son.addEventListener('timeupdate', () => { if (document.hidden) suivre(); });
son.addEventListener('ended', () => { const n = lireEtat().sourate; if (n < 114) void ouvrir(n + 1); });
son.addEventListener('error', () => { if (son.src) { chargee = ''; changer({ charge: false, joue: false, erreur: 'Le son ne se charge pas. Vérifiez votre connexion.' }); } });

export async function ouvrir(sourate: number, verset = 0, jouer = true) {
  const mien = ++jeton, { qari } = lireEtat();
  arreterExtrait();
  son.pause();
  changer({ sourate, versets: [], textes: null, i: 0, mot: -1, temps: 0, duree: 0, charge: true, erreur: '', position: { sourate, verset } });
  lireTextes(sourate).then((textes) => { if (mien === jeton) changer({ textes }); }).catch(() => { /* l'arabe suffit */ });
  try {
    const [r, locale] = await Promise.all([lireRecitation(qari, sourate), sourceLocale(qari, sourate)]);
    if (mien !== jeton) { if (locale?.startsWith('blob:')) URL.revokeObjectURL(locale); return; }
    const versets = composer(sourate, r), i = Math.max(0, versets.findIndex((v) => v.n === verset));
    if (urlLocale) URL.revokeObjectURL(urlLocale);
    urlLocale = locale?.startsWith('blob:') ? locale : '';
    son.src = locale ?? r.audio;
    chargee = `${qari}:${sourate}`;
    nouvelleEcoute(sourate, qari);
    son.defaultPlaybackRate = son.playbackRate = lireEtat().reglages.vitesse;
    const de = i > 0 ? versets[i]!.de : 0;
    if (de) son.currentTime = de + 0.01;
    changer({ versets, ...situer(versets, de + 0.01), temps: de, charge: jouer });
    annoncer();
    if (jouer) await son.play();
  } catch (e) {
    if (mien !== jeton || (e as Error).name === 'AbortError') return;
    const bloque = (e as Error).name === 'NotAllowedError';
    changer({ charge: false, joue: false, erreur: bloque ? '' : 'Cette sourate ne se charge pas. Vérifiez votre connexion.' });
  }
}

export function basculer() {
  const e = lireEtat();
  if (chargee !== `${e.qari}:${e.sourate}`) return void ouvrir(e.sourate, e.position?.sourate === e.sourate ? e.position.verset : 0);
  arreterExtrait();
  if (son.paused) son.play().catch(() => {}); else son.pause();
}
export const pause = () => son.pause();
export function sauter(d: number) {
  const { versets, i } = lireEtat();
  const v = versets[Math.max(0, Math.min(versets.length - 1, i + d))];
  if (v) son.currentTime = v.de + 0.01;
}
export function placer(part: number) { const { duree } = lireEtat(); if (duree) son.currentTime = Math.min(duree - 0.1, part * duree); }
export function vitesse(v: number) { son.playbackRate = v; etatMedia(); }

/** Après un changement de qari : même sourate, même verset, nouvelle voix au prochain « lecture ». */
export function oublierSource() {
  jeton++; chargee = ''; son.pause(); son.removeAttribute('src'); son.load();
  changer({ versets: [], textes: null, charge: false, joue: false, i: 0, mot: -1, temps: 0, duree: 0 });
}

/** Changement de voix depuis un widget : l'écoute en cours continue au même verset. */
export function changerVoix(qari: string) {
  const e = lireEtat();
  if (qari === e.qari) return;
  const suite = e.joue || e.charge;
  changer({ qari });
  validerQari();
  oublierSource();
  if (suite) void ouvrir(e.sourate, e.position?.sourate === e.sourate ? e.position.verset : 0);
}

// --- Écran verrouillé et notification ---
const base = NATIF ? SITE : location.origin;
let imageDe = '';
function annoncer() {
  const e = lireEtat(), s = CORAN[e.sourate - 1], q = qariDe(e.qari), v = e.versets[e.i];
  if (!s) return;
  MediaSession.setMetadata({
    title: v?.n ? `${s.translitteration}, verset ${v.n}` : s.translitteration, artist: q.nom, album: 'Tilawa',
    // Android garde l'image précédente : inutile de la retélécharger à chaque verset.
    ...(NATIF && imageDe === q.cle ? {} : { artwork: [q.photo ? { src: `${base}/qaris/${q.cle}.webp`, sizes: '440x440', type: 'image/webp' } : { src: `${base}/icone-512.png`, sizes: '512x512', type: 'image/png' }] }),
  }).catch(() => {});
  imageDe = q.cle;
}
function etatMedia() {
  MediaSession.setPlaybackState({ playbackState: son.paused ? 'paused' : 'playing' }).catch(() => {});
  if (Number.isFinite(son.duration)) MediaSession.setPositionState({ duration: son.duration, position: Math.min(son.currentTime, son.duration), playbackRate: son.playbackRate }).catch(() => {});
}
export function brancherMedia() {
  const f = (action: Parameters<typeof MediaSession.setActionHandler>[0]['action'], h: (d: { seekTime?: number | null }) => void) => MediaSession.setActionHandler({ action }, h).catch(() => {});
  f('play', () => { if (son.paused) basculer(); });
  f('pause', pause);
  f('stop', pause);
  f('previoustrack', () => sauter(-1));
  f('nexttrack', () => sauter(1));
  f('seekto', (d) => { if (d.seekTime != null) son.currentTime = d.seekTime; });
}

// --- Extrait sur l'écran de choix : les premiers versets d'Al-Fatihah ---
const DUREE_EXTRAIT = 25;
let apercu: HTMLAudioElement | null = null, jetonExtrait = 0;

export function arreterExtrait() {
  jetonExtrait++;
  apercu?.pause(); apercu = null;
  if (lireEtat().extrait) changer({ extrait: null });
}
export async function ecouterExtrait(cle: string) {
  if (lireEtat().extrait?.cle === cle) return arreterExtrait();
  arreterExtrait();
  son.pause();
  const mien = jetonExtrait;
  const a = (apercu = new Audio());
  changer({ extrait: { cle, mot: -1, v: 0, part: 0, versets: [] }, erreur: '' });
  try {
    const r = await lireRecitation(cle, 1);
    if (mien !== jetonExtrait) return;
    const versets = composer(1, r);
    const fin = versets.filter((v) => v.a <= DUREE_EXTRAIT).at(-1)?.a ?? DUREE_EXTRAIT;
    a.src = r.audio;
    a.onended = arreterExtrait;
    await a.play();
    const tic = () => {
      if (mien !== jetonExtrait) return;
      const t = a.currentTime, p = situer(versets, t);
      if (t >= fin) return arreterExtrait();
      a.volume = Math.min(1, (fin - t) / 1.2);
      changer({ extrait: { cle, versets, v: p.i, mot: p.mot, part: t / fin } });
      setTimeout(tic, 90);
    };
    tic();
  } catch {
    if (mien === jetonExtrait) { arreterExtrait(); changer({ erreur: 'L’extrait ne se charge pas. Vérifiez votre connexion.' }); }
  }
}
