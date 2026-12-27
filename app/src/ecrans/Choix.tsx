import { useState } from 'react';
import { Portrait } from '../commun';
import { aller, changer, useEtat, validerQari } from '../etat';
import { Logo, Onde, Plein, Trait, D } from '../icones';
import { arreterExtrait, ecouterExtrait, oublierSource } from '../lecteur';
import { nomDe, qariDe, QARIS } from '../qaris';
import { gardees, telecharger, TOUTES } from '../telechargements';

export function Choix() {
  const e = useEtat(), cours = qariDe(e.qari), x = e.extrait;
  const [depart] = useState(e.qari);
  const valider = () => { arreterExtrait(); validerQari(); if (e.qari !== depart) oublierSource(); };
  const choisir = (cle: string) => { changer({ qari: cle }); if (x && x.cle !== cle) arreterExtrait(); };
  const complet = gardees(e.locaux, e.qari) >= 114;
  const boutons = <>
    {!complet && <button className="btn principal" onClick={() => { valider(); void telecharger(e.qari, TOUTES); aller('telechargement'); }}>Télécharger le Coran de ce qari<small>environ {cours.go} Go</small></button>}
    <button className={complet ? 'btn principal' : 'btn discret'} onClick={() => { valider(); aller('sourates'); }}>{complet ? 'Écouter' : 'Écouter sans télécharger'}</button>
  </>;
  return (
    <div className="choix">
      <div className="choix-defile">
        <section className="choix-tete">
          <Logo />
          <div className={`medaillon${x ? ' chante' : ''}`}>
            <svg viewBox="0 0 300 300" fill="none" stroke="#C9D5FF" aria-hidden="true">
              <g className="tourne" strokeWidth=".8" opacity=".55"><rect x="58" y="58" width="184" height="184" transform="rotate(22.5 150 150)" /><rect x="58" y="58" width="184" height="184" transform="rotate(67.5 150 150)" /></g>
              <g strokeWidth="1.4"><rect x="58" y="58" width="184" height="184" /><rect x="58" y="58" width="184" height="184" transform="rotate(45 150 150)" /></g>
              <circle cx="150" cy="150" r="140" strokeWidth=".8" opacity=".55" />
              {x && <circle cx="150" cy="150" r="140" stroke="#F5CB6B" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray={`${x.part} 1`} transform="rotate(-90 150 150)" />}
            </svg>
            {cours.photo ? <img key={cours.cle} src={`/qaris/${cours.cle}.webp`} alt={`Portrait de ${nomDe(cours)}`} /> : <span lang="ar" dir="rtl" className="medaillon-nom">{cours.arabe}</span>}
          </div>
          <div className="choix-texte">
            <h1>Quelle voix pour vous accompagner ?</h1>
            <p>Choisissez votre qari. Vous pourrez en changer quand vous voulez, et en garder plusieurs.</p>
          </div>
          <div className="choix-actions pc">{boutons}</div>
        </section>
        <section className="qaris" aria-label="Choix du qari">
          {QARIS.map((q) => {
            const on = q.cle === e.qari, chante = x?.cle === q.cle, v = chante ? x.versets[x.v] : undefined;
            return (
              <div key={q.cle} className={`qari${on ? ' on' : ''}`}>
                <button className="qari-choix" onClick={() => choisir(q.cle)} aria-pressed={on}>
                  <Portrait qari={q} taille={76} />
                  <span className="qari-texte">
                    <b>{nomDe(q)}</b>
                    <span>{q.lieu}</span>
                  </span>
                </button>
                <button className="rond bord" onClick={() => { changer({ qari: q.cle }); void ecouterExtrait(q.cle); }} aria-label={`${chante ? 'Arrêter' : 'Écouter'} l’extrait de ${q.nom}`}>{chante ? <Onde /> : <Plein d="M4 2.2v11.6L14 8z" />}</button>
                {chante && <p className="qari-verset" lang="ar" dir="rtl">{v ? v.ar.map((m, i) => <span key={i} className={v.mots ? (i === x.mot ? 'lit' : i < x.mot ? '' : 'loin') : 'lit'}>{m} </span>) : <span className="loin">…</span>}</p>}
              </div>
            );
          })}
          {e.erreur && <p className="erreur" role="alert"><Trait d={D.fermer} t={14} />{e.erreur}</p>}
        </section>
      </div>
      <div className="choix-actions bas">{boutons}</div>
    </div>
  );
}
