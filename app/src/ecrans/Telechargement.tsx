import { CORAN } from '../coran';
import { aller, regler, useEtat, type Langue } from '../etat';
import { nomDe, qariDe } from '../qaris';
import { gardees, reprendre, suspendre, telecharger, TOUTES } from '../telechargements';

export const LANGUES: [Langue, string, string][] = [['ar', 'Arabe', 'ar'], ['ph', 'Phonétique', 'ar-Latn'], ['fr', 'Français', 'fr'], ['en', 'Anglais', 'en']];
export const basculerLangue = (toutes: Langue[], l: Langue) => {
  const n = toutes.includes(l) ? toutes.filter((x) => x !== l) : [...toutes, l];
  if (n.length) regler({ langues: n });
};

export function Telechargement() {
  const e = useEtat(), q = qariDe(e.tel?.cle ?? e.qari), t = e.tel, n = gardees(e.locaux, q.cle), fini = n >= 114, actif = !!t?.actif;
  const courante = CORAN[(t?.sourate || TOUTES.find((k) => !e.locaux[`${q.cle}:${k}`]) || 114) - 1];
  return (
    <div className="tel">
      <div className="anneau">
        <svg viewBox="-200 -200 400 400" role="img" aria-label={`${n} sourates téléchargées sur 114`}>
          {TOUTES.map((k) => {
            const la = !!e.locaux[`${q.cle}:${k}`], ici = actif && t.sourate === k;
            return <line key={k} x1="0" y1={la ? -166 : ici ? -182 + 16 * t.part : -182} x2="0" y2="-192" transform={`rotate(${((k - 1) * 360 / 114).toFixed(2)})`} stroke={la ? '#E4E9FB' : ici ? '#F5CB6B' : 'rgba(201,213,255,.3)'} strokeWidth="4" strokeLinecap="round" />;
          })}
        </svg>
        <div><span lang="ar" dir="rtl" className="anneau-nom">{courante?.arabe}</span><span className="anneau-compte">{n} sur 114 sourates</span></div>
      </div>
      <div className="tel-texte">
        <div className="pile10">
          <h1>{fini ? 'Le Coran est sur votre appareil' : actif ? 'Le Coran arrive sur votre appareil' : 'Téléchargement en pause'}</h1>
          <p>{nomDe(q)}. {fini ? 'Vous pouvez écouter sans connexion.' : 'Vous pouvez déjà écouter, le reste arrive pendant que l’application est ouverte.'}</p>
          {t?.erreur && <p className="erreur" role="alert">{t.erreur}</p>}
        </div>
        <div className="pile12">
          <h2>Les titres à afficher pendant l’écoute</h2>
          <div className="puces">{LANGUES.map(([l, nom]) => { const on = e.reglages.langues.includes(l); return <button key={l} className={`puce${on ? ' on' : ''}`} aria-pressed={on} onClick={() => basculerLangue(e.reglages.langues, l)}>{nom}</button>; })}</div>
        </div>
        <div className="puces">
          <button className="btn principal large" onClick={() => aller('sourates')}>Commencer à écouter</button>
          {!fini && <button className="btn bord" onClick={() => (actif ? suspendre() : t ? reprendre() : void telecharger(q.cle, TOUTES))}>{actif ? 'Mettre en pause' : 'Reprendre'}</button>}
        </div>
      </div>
    </div>
  );
}
