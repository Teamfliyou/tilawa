import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { APK_VERSION, NATIF } from './config';
import { abonner, aller, changer, lireEtat, validerQari } from './etat';
import { basculer, changerVoix, ouvrir, sauter } from './lecteur';
import { QARIS } from './qaris';

/** Partie native : app/android/app/src/main/java/fr/teamfliyou/tilawa/widgets/. */
interface Commande { action: 'basculer' | 'precedent' | 'suivant' | 'ouvrir' | 'qari' | 'afficher'; sourate?: number; qari?: string; visible: boolean }
interface EtatWidget { qari: string; sourate: number; verset: number; joue: boolean; commence: boolean; favoris: number[] }
export type GenreWidget = 'lecteur' | 'sourates' | 'raccourci';
interface Pont {
  preparer(o: { qaris: { cle: string; nom: string; lettre: string; teinte: string }[] }): Promise<{ version: number; qari?: string | null }>;
  publier(o: EtatWidget): Promise<void>;
  epingler(o: { genre: GenreWidget }): Promise<{ ok: boolean }>;
  addListener(nom: 'commande', f: (c: Commande) => void): Promise<PluginListenerHandle>;
}
const pont = registerPlugin<Pont>('Widgets');
/** Faux sur le web, et sur un APK d'avant les widgets qui aurait reçu cette version du site. */
export const WIDGETS = Capacitor.isPluginAvailable('Widgets');
export const epingler = (genre: GenreWidget) => pont.epingler({ genre }).then((r) => r.ok).catch(() => false);

const connu = (cle?: string | null): cle is string => QARIS.some((q) => q.cle === cle);

function obeir(c: Commande) {
  const e = lireEtat();
  if (c.action === 'qari') { if (connu(c.qari)) changerVoix(c.qari); return; }
  if (c.action === 'afficher') { if (e.versets.length) aller('lecteur'); return; }
  if (c.action === 'ouvrir' && c.sourate && c.sourate >= 1 && c.sourate <= 114) {
    const memeVoix = !connu(c.qari) || c.qari === e.qari;
    // Déjà à l'écoute : on ne repart pas en arrière.
    if (memeVoix && e.versets.length && e.sourate === c.sourate) { if (!e.joue) basculer(); }
    else {
      if (!memeVoix) changer({ qari: c.qari! });
      void ouvrir(c.sourate, e.position?.sourate === c.sourate ? e.position.verset : 0);
    }
  } else if (c.action === 'precedent' || c.action === 'suivant') {
    if (e.versets.length) sauter(c.action === 'suivant' ? 1 : -1); else basculer();
  } else if (c.action === 'basculer') basculer();
  else return;
  validerQari();
  if (c.visible) aller('lecteur');
}

export async function brancherWidgets() {
  // Les APK d'avant les widgets portent le numéro 1.
  if (!WIDGETS) { if (NATIF) changer({ apk: 'annonce' }); return; }
  const { version, qari } =await pont.preparer({ qaris: QARIS.map(({ cle, nom, lettre, teinte }) => ({ cle, nom, lettre, teinte })) });
  if (version < APK_VERSION) changer({ apk: 'annonce' });
  if (connu(qari)) changerVoix(qari);
  let dernier = '', attente = 0;
  const publier = () => {
    attente = 0;
    const e = lireEtat(), v = e.versets[e.i];
    const etat: EtatWidget = {
      qari: e.qari, sourate: e.sourate, verset: v ? v.n : e.position?.sourate === e.sourate ? e.position.verset : 0,
      joue: e.joue, commence: !!e.position, favoris: e.favoris,
    };
    const texte = JSON.stringify(etat);
    if (texte === dernier) return;
    dernier = texte;
    pont.publier(etat).catch(() => { dernier = ''; });
  };
  // L'état change plusieurs fois par seconde pendant la récitation : on regroupe.
  abonner(() => { attente ||= window.setTimeout(publier, 200); });
  publier();
  await pont.addListener('commande', obeir);
}
