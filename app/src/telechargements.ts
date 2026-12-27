import { Capacitor } from '@capacitor/core';
import { FileTransfer } from '@capacitor/file-transfer';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { lireRecitation, lireTextes } from './api';
import { coffre } from './coffre';
import { NATIF } from './config';
import { changer, lireEtat } from './etat';

/*
 * L'audio va de son hébergeur directement dans le stockage privé de l'appareil,
 * uniquement quand l'utilisateur le demande : fichiers privés sur Android, IndexedDB sur le web.
 */
const cleDe = (qari: string, n: number) => `${qari}:${n}`;
const chemin = (qari: string, n: number) => `audio/${qari}/${n}.mp3`;
let arret: AbortController | null = null;

export async function relire() {
  const cles = await coffre.cles('audio').catch(() => [] as string[]);
  const locaux: Record<string, number> = {};
  for (const k of cles) locaux[k] = 1;
  changer({ locaux });
}

export async function sourceLocale(qari: string, n: number): Promise<string | null> {
  if (!lireEtat().locaux[cleDe(qari, n)]) return null;
  try {
    if (NATIF) {
      const { uri } = await Filesystem.stat({ path: chemin(qari, n), directory: Directory.Data });
      return Capacitor.convertFileSrc(uri);
    }
    const b = await coffre.lire<Blob>('audio', cleDe(qari, n));
    if (b instanceof Blob) return URL.createObjectURL(b);
  } catch { /* fichier disparu : on repasse en ligne */ }
  await coffre.effacer('audio', cleDe(qari, n)).catch(() => {});
  await relire();
  return null;
}

class PlusDePlace extends Error {}
async function verifierPlace(octets: number) {
  const { quota = Infinity, usage = 0 } = (await navigator.storage?.estimate?.().catch(() => ({}) as StorageEstimate)) ?? {};
  if (quota - usage < octets + 50e6) throw new PlusDePlace();
}

async function prendre(qari: string, n: number, signal: AbortSignal, avance: (p: number) => void) {
  const [r] = await Promise.all([lireRecitation(qari, n), lireTextes(n).catch(() => null)]);
  signal.throwIfAborted();
  if (NATIF) {
    const tete = await fetch(r.audio, { method: 'HEAD', signal }).catch(() => null);
    await verifierPlace(Number(tete?.headers.get('content-length')) || 20e6);
    const final = chemin(qari, n), partiel = `${final}.part`;
    await Filesystem.mkdir({ path: `audio/${qari}`, directory: Directory.Data, recursive: true }).catch(() => {});
    const { uri } = await Filesystem.getUri({ path: partiel, directory: Directory.Data });
    const ecoute = await FileTransfer.addListener('progress', (p) => { if (p.url === r.audio && p.contentLength > 0) avance(p.bytes / p.contentLength); });
    try { await FileTransfer.downloadFile({ url: r.audio, path: uri, progress: true }); } finally { await ecoute.remove(); }
    if (signal.aborted) { await Filesystem.deleteFile({ path: partiel, directory: Directory.Data }).catch(() => {}); signal.throwIfAborted(); }
    await Filesystem.deleteFile({ path: final, directory: Directory.Data }).catch(() => {});
    await Filesystem.rename({ from: partiel, to: final, directory: Directory.Data, toDirectory: Directory.Data });
    await coffre.ecrire('audio', cleDe(qari, n), 1);
    return;
  }
  const rep = await fetch(r.audio, { signal });
  if (!rep.ok || !rep.body) throw new Error(`Réponse ${rep.status}`);
  const total = Number(rep.headers.get('content-length')) || 0;
  await verifierPlace(total);
  const morceaux: BlobPart[] = [];
  let recu = 0;
  for (const l = rep.body.getReader(); ;) {
    const { done, value } = await l.read();
    if (done) break;
    morceaux.push(value as BlobPart); recu += value.byteLength;
    if (total) avance(recu / total);
  }
  if (total && recu !== total) throw new Error('Fichier incomplet');
  await coffre.ecrire('audio', cleDe(qari, n), new Blob(morceaux, { type: 'audio/mpeg' }));
}

/** Télécharge les sourates demandées qui manquent encore, une par une. Relancer = reprendre. */
export async function telecharger(qari: string, sourates: number[]) {
  const t = lireEtat().tel;
  if (t?.actif && t.cle === qari) {
    const plus = sourates.filter((n) => n !== t.sourate && !t.file.includes(n) && !lireEtat().locaux[cleDe(qari, n)]);
    return changer({ tel: { ...t, file: [...t.file, ...plus] } });
  }
  arret?.abort();
  const a = (arret = new AbortController());
  navigator.storage?.persist?.().catch(() => {});
  let echecs = 0;
  changer({ tel: { cle: qari, actif: true, sourate: 0, part: 0, erreur: '', file: sourates.filter((n) => !lireEtat().locaux[cleDe(qari, n)]) } });
  while (!a.signal.aborted) {
    const e = lireEtat().tel!, n = e.file[0];
    if (n === undefined) { changer({ tel: null }); break; }
    changer({ tel: { ...e, sourate: n, part: 0 } });
    let vu = 0;
    try {
      await prendre(qari, n, a.signal, (p) => {
        const x = lireEtat().tel;
        if (!a.signal.aborted && x && p - vu >= 0.02) { vu = p; changer({ tel: { ...x, part: p } }); }
      });
      if (a.signal.aborted) break;
      echecs = 0;
      const x = lireEtat();
      changer({ locaux: { ...x.locaux, [cleDe(qari, n)]: 1 }, tel: { ...x.tel!, part: 1, file: x.tel!.file.filter((k) => k !== n) } });
    } catch (err) {
      if (a.signal.aborted) break;
      const plein = err instanceof PlusDePlace || (err as Error).name === 'QuotaExceededError';
      if (!plein && ++echecs < 4) { await new Promise((ok) => setTimeout(ok, 1500 * echecs)); continue; }
      changer({ tel: { ...lireEtat().tel!, actif: false, erreur: plein ? 'Il n’y a plus assez de place sur l’appareil.' : 'Connexion perdue. Reprenez quand vous voulez, rien n’est perdu.' } });
      break;
    }
  }
}
export function suspendre() {
  arret?.abort(); arret = null;
  const t = lireEtat().tel;
  if (t) changer({ tel: { ...t, actif: false, part: 0 } });
}
export const reprendre = () => { const t = lireEtat().tel; if (t) void telecharger(t.cle, t.file); };

export async function supprimer(qari: string, sourates: number[]) {
  const t = lireEtat().tel;
  if (t?.cle === qari && sourates.length > 1) { suspendre(); changer({ tel: null }); }
  for (const n of sourates) {
    if (!lireEtat().locaux[cleDe(qari, n)]) continue;
    if (NATIF) await Filesystem.deleteFile({ path: chemin(qari, n), directory: Directory.Data }).catch(() => {});
    await coffre.effacer('audio', cleDe(qari, n));
  }
  await relire();
}
export const gardees = (locaux: Record<string, number>, qari: string) => Object.keys(locaux).filter((k) => k.startsWith(`${qari}:`)).length;
export const TOUTES = Array.from({ length: 114 }, (_, i) => i + 1);
