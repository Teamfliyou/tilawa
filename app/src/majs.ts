import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { BUILD, NATIF, SITE } from './config';
import { changer } from './etat';

/**
 * Mises à jour après un envoi sur GitHub (Vercel republie le site) :
 * - web : le nouveau site est préparé en arrière-plan puis proposé ;
 * - Android : l'application télécharge le nouveau paquet et l'installe au prochain démarrage.
 */
export async function demarrerMajs() {
  if (!NATIF) {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    const { registerSW } = await import('virtual:pwa-register');
    const appliquer = registerSW({
      onNeedRefresh: () => changer({ maj: () => void appliquer(true) }),
      onRegisteredSW: (_u, r) => { if (r) setInterval(() => void r.update().catch(() => {}), 3_600_000); },
    });
    return;
  }
  // Sans cet appel, le module revient à la version précédente : c'est le filet de sécurité.
  await CapacitorUpdater.notifyAppReady();
  try {
    const r = await fetch(`${SITE}/maj/version.json`, { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.json()) as { build: number; version: string; fichier: string; sha256: string };
    if (!(v.build > BUILD)) return;
    const { bundles } = await CapacitorUpdater.list();
    const pret = bundles.find((b) => b.version === v.version && (b.status === 'success' || b.status === 'pending'))
      ?? await CapacitorUpdater.download({ url: `${SITE}/maj/${v.fichier}`, version: v.version, checksum: v.sha256 });
    await CapacitorUpdater.next({ id: pret.id });
    changer({ maj: () => void CapacitorUpdater.set({ id: pret.id }) });
  } catch { /* hors ligne : on réessaiera au prochain démarrage */ }
}
