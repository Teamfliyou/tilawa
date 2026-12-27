import { useState } from 'react';
import { Portrait } from '../commun';
import { APK_ADRESSE, BUILD } from '../config';
import { aller, useEtat } from '../etat';
import { D, Trait } from '../icones';
import { nomDe, QARIS } from '../qaris';
import { gardees, supprimer, telecharger, TOUTES } from '../telechargements';
import { epingler, WIDGETS, type GenreWidget } from '../widgets';

export function Plus() {
  const e = useEtat(), [effacer, setEffacer] = useState('');
  return (
    <div className="biblio"><div className="biblio-dedans plus">
      <header className="plus-tete"><button className="rond clair" onClick={() => aller('sourates')} aria-label="Retour aux sourates"><Trait d={D.retour} e={2} /></button><h1>Réglages</h1></header>
      {e.apk && <section className="carte"><h2>Nouvelle application</h2>
        <p>Elle ajoute des widgets à votre écran d’accueil. Vos téléchargements, favoris et réglages sont gardés.</p>
        <p>1. Le téléchargement se fait dans votre navigateur. S’il n’a pas démarré, touchez « Télécharger ».<br />2. Ouvrez le fichier tilawa.apk. Si Android le demande, autorisez l’installation depuis ce navigateur.<br />3. Touchez « Mettre à jour ». Ne désinstallez pas Tilawa avant.</p>
        <a className="btn principal" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none', color: 'var(--nuit)' }} href={APK_ADRESSE} target="_blank" rel="noreferrer">Télécharger</a></section>}
      <section className="carte">
        <h2>Sur cet appareil</h2>
        <p>Les récitations téléchargées s’écoutent sans connexion.</p>
        {QARIS.map((q) => {
          const n = gardees(e.locaux, q.cle), vient = e.tel?.cle === q.cle && e.tel.actif;
          return <div className="stock" key={q.cle}><Portrait qari={q} taille={48} /><span><b>{nomDe(q)}</b><span>{n ? `${n} sur 114 sourates` : `environ ${q.go} Go pour tout le Coran`}{vient ? ', en cours' : ''}</span></span>
            {n > 0 && <button className="btn bord petit" onClick={() => { if (effacer !== q.cle) return setEffacer(q.cle); setEffacer(''); void supprimer(q.cle, TOUTES); }}>{effacer === q.cle ? 'Confirmer' : 'Supprimer'}</button>}
            {n < 114 && !vient && <button className="btn bord petit" onClick={() => void telecharger(q.cle, TOUTES)}>Télécharger</button>}</div>;
        })}
      </section>
      {WIDGETS && <section className="carte"><h2>Widgets</h2><Widgets /></section>}
      <section className="carte apropos">
        <h2>À propos et crédits</h2>
        <h3>Récitations et minutage</h3>
        <p>Quran Foundation (<a href="https://quran.com" target="_blank" rel="noreferrer">Quran.com</a>) et QuranicAudio. L’audio est lu directement chez son hébergeur. Récitateurs : {QARIS.map(nomDe).join(', ')}.</p>
        <h3>Texte arabe</h3>
        <p>The Noble Qur’an Encyclopedia (<a href="https://quranenc.com" target="_blank" rel="noreferrer">QuranEnc.com</a>), via quran-json 3.1.2, CC BY-SA 4.0.</p>
        <h3>Traductions</h3>
        <p>Français : Rachid Maach{e.textes ? `, version ${e.textes.versions.fr}` : ''}. Anglais : Rowwad Translation Center{e.textes ? `, version ${e.textes.versions.en}` : ''}. Source : <a href="https://quranenc.com" target="_blank" rel="noreferrer">QuranEnc.com</a>. Phonétique : Quran.com.</p>
        <h3>Photos (Wikimedia Commons, recadrées)</h3>
        <ul>{QARIS.map((q) => q.photo && <li key={q.cle}><a href={q.photo.lien} target="_blank" rel="noreferrer">{nomDe(q)}</a> : {q.photo.auteur}, {q.photo.licence}</li>)}</ul>
        <h3>Polices</h3>
        <p>Amiri, Amiri Quran et Instrument Sans, licence SIL OFL 1.1.</p>
        <h3>Vie privée</h3>
        <p>Aucune publicité, aucun compte. Vos favoris, réglages et votre position restent sur l’appareil.</p>
        <p>Pour savoir ce qui est écouté, l’application envoie des totaux anonymes : le jour, la sourate, le récitateur, la durée et le type d’application (site ou Android). Nous n’enregistrons ni nom, ni adresse IP, ni identifiant d’appareil.</p>
        <p className="aide">Version 1.0.{BUILD}</p>
      </section>
    </div></div>
  );
}

const GENRES: [GenreWidget, string, string][] = [
  ['lecteur', 'Lecteur', 'La sourate en cours : lecture, pause, verset suivant.'],
  ['sourates', 'Toutes les sourates', 'Choisir une voix et lancer une des 114 sourates.'],
  ['raccourci', 'Ma sourate', 'Votre sourate et votre voix, en un geste.'],
];
function Widgets() {
  const [souci, setSouci] = useState(false);
  return <>
    <p>Écoutez depuis votre écran d’accueil. Une fois posé, gardez le doigt sur un widget pour changer sa taille.</p>
    {GENRES.map(([g, nom, quoi]) => <div className="stock" key={g}><span><b>{nom}</b><span>{quoi}</span></span><button className="btn bord petit" aria-label={`Ajouter le widget ${nom}`} onClick={() => void epingler(g).then((ok) => setSouci(!ok))}>Ajouter</button></div>)}
    {souci && <p className="info" role="status">Votre téléphone ne permet pas l’ajout d’ici. Gardez le doigt sur une zone vide de l’écran d’accueil, puis touchez Widgets et Tilawa.</p>}
  </>;
}
