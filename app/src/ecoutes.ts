import { API, NATIF } from './config';

/**
 * Compteur d'écoute anonyme : des totaux par jour, sourate et qari, sans identifiant ni heure.
 * Ils attendent sur l'appareil (écoute hors ligne) puis partent vers /api/ecoutes.
 */
interface Total { ecoutes: number; secondes: number }
type Attente = Record<string, Total>;
const CLE = 'tilawa-ecoutes';
/** En dessous, ce n'est pas une écoute : on a seulement ouvert la sourate. */
const SEUIL = 10;
const PAR_ENVOI = 200;

const lire = (): Attente => { try { return JSON.parse(localStorage.getItem(CLE) ?? '{}') as Attente; } catch { return {}; } };
const ecrire = (a: Attente) => { try { if (Object.keys(a).length) localStorage.setItem(CLE, JSON.stringify(a)); else localStorage.removeItem(CLE); } catch { /* stockage plein ou bloqué */ } };
function ajouter(cle: string, t: Total) {
  const a = lire(), v = a[cle] ?? { ecoutes: 0, secondes: 0 };
  a[cle] = { ecoutes: v.ecoutes + t.ecoutes, secondes: v.secondes + t.secondes };
  ecrire(a);
}
function aujourdhui() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// --- Mesure ---
let quoi = '', comptee = false, reste = 0, repere = { son: 0, le: 0 };

export function nouvelleEcoute(sourate: number, qari: string) {
  ranger();
  quoi = `${sourate}|${qari}`; comptee = false; reste = 0; repere = { son: 0, le: Date.now() };
}
/** Après un saut dans la sourate, on repart de là : le passage sauté ne compte pas. */
export function reprendreMesure(son: HTMLAudioElement) { repere = { son: son.currentTime, le: Date.now() }; }

/** Ajoute le temps vraiment écouté : jamais plus que l'horloge, ni que l'avancée du son. */
export function avancer(son: HTMLAudioElement) {
  if (!quoi || son.seeking) return;
  const le = Date.now(), d = Math.min((le - repere.le) / 1000, (son.currentTime - repere.son) / (son.playbackRate || 1));
  reprendreMesure(son);
  if (d > 0) reste += d;
  if (reste >= (comptee ? 15 : SEUIL)) ranger();
}
function ranger() {
  if (!quoi || (!comptee && reste < SEUIL)) return;
  const secondes = Math.floor(reste);
  if (!secondes) return;
  ajouter(`${aujourdhui()}|${quoi}`, { ecoutes: comptee ? 0 : 1, secondes });
  comptee = true; reste -= secondes;
}

// --- Envoi ---
let enCours = false;
async function envoyer() {
  if (enCours || !navigator.onLine) return;
  const tout = Object.entries(lire()).slice(0, PAR_ENVOI);
  if (!tout.length) return;
  enCours = true;
  // Retirés avant l'envoi, remis s'il échoue : ce qui est écouté pendant ce temps n'est pas perdu.
  const suite = lire();
  for (const [k] of tout) delete suite[k];
  ecrire(suite);
  const lignes = tout.map(([k, t]) => {
    const [jour, sourate, qari] = k.split('|');
    return { jour, sourate: Number(sourate), qari, ecoutes: Math.min(500, t.ecoutes), secondes: Math.min(86_400, t.secondes) };
  });
  try {
    const r = await fetch(`${API}/api/ecoutes`, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ plateforme: NATIF ? 'android' : 'web', lignes }) });
    if (r.status >= 500) throw new Error(`Réponse ${r.status}`);
  } catch { for (const [k, t] of tout) ajouter(k, t); }
  enCours = false;
}

export function brancherEcoutes() {
  const partir = () => { ranger(); void envoyer(); };
  addEventListener('online', partir);
  document.addEventListener('visibilitychange', () => { if (document.hidden) partir(); });
  setInterval(partir, 5 * 60_000);
  partir();
}
