import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE, NATIF, SUPABASE_CLE, SUPABASE_URL } from './config';
import { abonner, changer, lireEtat, validerFavoris, validerPosition, validerReglages } from './etat';

/*
 * Le compte est facultatif. Sans lui, rien ne quitte l'appareil.
 * Avec lui, seuls les favoris, les réglages et la dernière position sont envoyés.
 */
let client: Promise<SupabaseClient> | undefined, uid = '', envoye = 0, minuteur: ReturnType<typeof setTimeout> | undefined;
const LIE = 'tilawa-compte';
const retour = () => (NATIF ? SITE : location.origin);

function sb() {
  return (client ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const c = createClient(SUPABASE_URL, SUPABASE_CLE, { auth: { storageKey: 'tilawa-session' } });
    c.auth.onAuthStateChange((evt, session) => {
      const avant = uid;
      uid = session?.user.id ?? '';
      changer({ compte: session ? { email: session.user.email ?? '' } : null, ...(evt === 'PASSWORD_RECOVERY' ? { nouveauMotDePasse: true, ecran: 'plus' as const } : {}) });
      // Hors du rappel : Supabase interdit d'attendre une requête à l'intérieur.
      if (uid && uid !== avant) setTimeout(() => void synchroniser(), 0);
    });
    return c;
  }));
}

export async function synchroniser() {
  if (!uid) return;
  const moi = uid;
  changer({ synchro: 'encours' });
  try {
    const { data, error } = await (await sb()).from('etat_utilisateur').select('favoris, reglages, position, modifie_le').eq('user_id', moi).maybeSingle();
    if (error) throw error;
    if (moi !== uid) return;
    const e = lireEtat(), premiere = localStorage.getItem(LIE) !== moi;
    if (data) {
      const loin = Date.parse(data.modifie_le as string), favoris = validerFavoris(data.favoris);
      if (premiere) {
        changer({ favoris: validerFavoris([...favoris, ...e.favoris]), reglages: garderFond(data.reglages), position: validerPosition(data.position) ?? e.position });
      } else if (loin > e.modifieLe) {
        changer({ favoris, reglages: garderFond(data.reglages), position: validerPosition(data.position), modifieLe: loin }, true);
        envoye = loin;
      }
    }
    localStorage.setItem(LIE, moi);
    if (lireEtat().modifieLe > envoye || !data) await envoyer(); else changer({ synchro: 'ok' });
  } catch { changer({ synchro: 'erreur' }); }
}
/** Le fond personnel reste sur l'appareil où il a été choisi. */
function garderFond(x: unknown) {
  const r = validerReglages(x), ici = lireEtat().reglages;
  return ici.decor === 'perso' || r.decor === 'perso' ? { ...r, decor: ici.decor } : r;
}
async function envoyer() {
  if (!uid) return;
  const { favoris, reglages, position, modifieLe } = lireEtat(), le = modifieLe || Date.now();
  const { error } = await (await sb()).from('etat_utilisateur').upsert({ user_id: uid, favoris, reglages, position, modifie_le: new Date(le).toISOString() });
  if (error) return changer({ synchro: 'erreur' });
  envoye = le;
  changer({ synchro: 'ok' });
}

export function demarrerCompte() {
  if (localStorage.getItem('tilawa-session') || /access_token=|error_code=/.test(location.hash)) void sb();
  abonner(() => {
    if (!uid || localStorage.getItem(LIE) !== uid || lireEtat().modifieLe <= envoye || minuteur) return;
    minuteur = setTimeout(() => { minuteur = undefined; void envoyer(); }, 4000);
  });
  document.addEventListener('visibilitychange', () => { if (!uid) return; if (document.hidden) { if (lireEtat().modifieLe > envoye) void envoyer(); } else if (!lireEtat().joue) void synchroniser(); });
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.', email_not_confirmed: 'Confirmez d’abord votre adresse avec le lien reçu par e-mail.',
  user_already_exists: 'Un compte existe déjà avec cet e-mail.', weak_password: 'Mot de passe trop simple : 8 caractères ou plus.',
  over_email_send_rate_limit: 'Trop d’e-mails envoyés. Réessayez dans une heure.', email_address_invalid: 'Cette adresse e-mail n’est pas valide.',
};
const dire = (e: { code?: string } | null) => (e ? (MESSAGES[e.code ?? ''] ?? 'Cela n’a pas marché. Réessayez dans un instant.') : '');

export async function connecter(email: string, password: string) { return dire((await (await sb()).auth.signInWithPassword({ email, password })).error); }
export async function inscrire(email: string, password: string) {
  const { data, error } = await (await sb()).auth.signUp({ email, password, options: { emailRedirectTo: retour() } });
  return { erreur: dire(error), confirmer: !error && !data.session };
}
export async function oublie(email: string) { return dire((await (await sb()).auth.resetPasswordForEmail(email, { redirectTo: retour() })).error); }
export async function changerMotDePasse(password: string) {
  const m = dire((await (await sb()).auth.updateUser({ password })).error);
  if (!m) changer({ nouveauMotDePasse: false });
  return m;
}
export async function deconnecter() { await (await sb()).auth.signOut({ scope: 'local' }); localStorage.removeItem(LIE); envoye = 0; changer({ synchro: '' }); }
export async function supprimerCompte() {
  const { error } = await (await sb()).rpc('supprimer_mon_compte');
  if (error) return dire(error);
  await deconnecter();
  return '';
}
