import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Totaux d'écoute anonymes, gardés dans Supabase. Trois variables, jamais dans Git :
 * SUPABASE_SECRET_KEY (clé « sb_secret_... »), ADMIN_MOT_DE_PASSE et, si besoin, SUPABASE_URL.
 * Sans la clé, rien n'est compté ; sans le mot de passe, la page /admin reste fermée.
 */
const URL_BASE = process.env.SUPABASE_URL || 'https://gwvaltrkphxzqjfdsbcw.supabase.co';
const CLE = process.env.SUPABASE_SECRET_KEY ?? '';
const MOT_DE_PASSE = process.env.ADMIN_MOT_DE_PASSE ?? '';
export const MIN_MOT_DE_PASSE = 16;

export const comptage = () => CLE !== '';
export const adminPret = () => comptage() && MOT_DE_PASSE.length >= MIN_MOT_DE_PASSE;

export interface Ligne { jour: string; sourate: number; qari: string; ecoutes: number; secondes: number }

async function appeler(fonction: string, corps: unknown): Promise<Response> {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${fonction}`, {
    method: 'POST', headers: { apikey: CLE, 'content-type': 'application/json' },
    body: JSON.stringify(corps), signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Supabase ${fonction} : ${r.status}`);
  return r;
}

const JOUR = 86_400_000;
const jourDe = (t: number) => new Date(t).toISOString().slice(0, 10);

export async function noter(plateforme: string, lignes: Ligne[]) {
  // Une écoute hors ligne peut arriver plus tard ; l'horloge de l'appareil peut être fausse.
  const min = jourDe(Date.now() - 60 * JOUR), max = jourDe(Date.now() + JOUR);
  const bonnes = lignes.filter((l) => l.jour >= min && l.jour <= max && jourDe(Date.parse(l.jour) || 0) === l.jour);
  if (bonnes.length) await appeler('noter_ecoutes', { p_plateforme: plateforme, p_lignes: bonnes });
}

export const lireStats = async (jours: number) =>
  (await appeler('lire_ecoutes', { p_depuis: jours ? jourDe(Date.now() - (jours - 1) * JOUR) : '2026-01-01' })).json();

const empreinte = (s: string) => createHash('sha256').update(s).digest();
export const motDePasseJuste = (entete: string | undefined) =>
  timingSafeEqual(empreinte(entete ?? ''), empreinte(`Bearer ${encodeURIComponent(MOT_DE_PASSE)}`));
