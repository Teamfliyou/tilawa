import { useState, type FormEvent } from 'react';
import { changerMotDePasse, connecter, deconnecter, inscrire, oublie, supprimerCompte, synchroniser } from '../compte';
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
      <header className="plus-tete"><button className="rond clair" onClick={() => aller('sourates')} aria-label="Retour aux sourates"><Trait d={D.retour} e={2} /></button><h1>Compte et réglages</h1></header>
      {e.apk && <section className="carte"><h2>Nouvelle application</h2>
        <p>Elle ajoute des widgets à votre écran d’accueil. Vos téléchargements, favoris et réglages sont gardés.</p>
        <p>1. Le téléchargement se fait dans votre navigateur. S’il n’a pas démarré, touchez « Télécharger ».<br />2. Ouvrez le fichier tilawa.apk. Si Android le demande, autorisez l’installation depuis ce navigateur.<br />3. Touchez « Mettre à jour ». Ne désinstallez pas Tilawa avant.</p>
        <a className="btn principal" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none', color: 'var(--nuit)' }} href={APK_ADRESSE} target="_blank" rel="noreferrer">Télécharger</a></section>}
      <section className="carte"><h2>Mon compte</h2><Compte /></section>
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
        <p>Aucune publicité, aucun suivi. Sans compte, vos favoris, réglages et votre position restent sur l’appareil. Avec un compte, ces trois informations et votre e-mail sont gardés chez Supabase, à Paris, et vous pouvez tout supprimer ici.</p>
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

function Compte() {
  const e = useEtat(), [mode, setMode] = useState<'entrer' | 'creer'>('entrer');
  const [mail, setMail] = useState(''), [mdp, setMdp] = useState(''), [info, setInfo] = useState(''), [souci, setSouci] = useState(''), [attente, setAttente] = useState(false), [sur, setSur] = useState(false);
  const faire = async (f: () => Promise<string>, ok = '') => {
    setAttente(true); setSouci(''); setInfo('');
    const m = await f().catch(() => 'Pas de connexion. Réessayez dans un instant.');
    setAttente(false);
    if (m) setSouci(m); else { setMdp(''); setInfo(ok); }
  };
  const retours = <>{souci && <p className="erreur" role="alert">{souci}</p>}{info && <p className="info" role="status">{info}</p>}</>;

  if (e.nouveauMotDePasse) return <form className="formulaire" onSubmit={(x) => { x.preventDefault(); void faire(() => changerMotDePasse(mdp), 'Mot de passe changé.'); }}>
    <label>Nouveau mot de passe<input type="password" required minLength={8} autoComplete="new-password" value={mdp} onChange={(x) => setMdp(x.target.value)} /></label>
    <button className="btn principal" disabled={attente}>Enregistrer</button>{retours}</form>;

  if (e.compte) return <div className="formulaire">
    <p><b>{e.compte.email}</b><br />{{ encours: 'Synchronisation…', ok: 'Favoris, réglages et position synchronisés.', erreur: 'La synchronisation a échoué. Tout reste gardé sur l’appareil.', '': '' }[e.synchro]}</p>
    <div className="puces"><button className="btn bord petit" onClick={() => void synchroniser()}>Synchroniser</button><button className="btn bord petit" onClick={() => void deconnecter()}>Se déconnecter</button>
      <button className="btn bord petit danger" disabled={attente} onClick={() => { if (!sur) return setSur(true); setSur(false); void faire(supprimerCompte, 'Votre compte et ses données sont supprimés.'); }}>{sur ? 'Confirmer la suppression' : 'Supprimer mon compte'}</button></div>{retours}</div>;

  const envoyer = (x: FormEvent) => {
    x.preventDefault();
    if (mode === 'entrer') return void faire(() => connecter(mail, mdp));
    let confirmer = false;
    void faire(async () => { const r = await inscrire(mail, mdp); confirmer = r.confirmer; return r.erreur; }).then(() => { if (confirmer) setInfo('Compte créé. Ouvrez le lien reçu par e-mail, puis connectez-vous.'); });
  };
  return <form className="formulaire" onSubmit={envoyer}>
    <p>Facultatif. Il sert à retrouver vos favoris, vos réglages et votre position sur tous vos appareils.</p>
    <label>E-mail<input type="email" required autoComplete="email" value={mail} onChange={(x) => setMail(x.target.value)} /></label>
    <label>Mot de passe<input type="password" required minLength={mode === 'creer' ? 8 : undefined} autoComplete={mode === 'creer' ? 'new-password' : 'current-password'} value={mdp} onChange={(x) => setMdp(x.target.value)} /></label>
    <button className="btn principal" disabled={attente}>{mode === 'creer' ? 'Créer mon compte' : 'Se connecter'}</button>
    <div className="puces"><button type="button" className="lien" onClick={() => { setMode(mode === 'creer' ? 'entrer' : 'creer'); setSouci(''); setInfo(''); }}>{mode === 'creer' ? 'J’ai déjà un compte' : 'Créer un compte'}</button>
      {mode === 'entrer' && <button type="button" className="lien" disabled={attente} onClick={() => (mail ? void faire(() => oublie(mail), 'Si un compte existe, un e-mail vient de partir.') : setSouci('Écrivez d’abord votre e-mail.'))}>Mot de passe oublié</button>}</div>{retours}</form>;
}
