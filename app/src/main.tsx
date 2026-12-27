import '@fontsource-variable/instrument-sans';
import '@fontsource/amiri/700.css';
import '@fontsource/amiri-quran';
import './style.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { coffre } from './coffre';
import { chargerCoran } from './coran';
import { Choix } from './ecrans/Choix';
import { Lecteur } from './ecrans/Lecteur';
import { Plus } from './ecrans/Plus';
import { Sourates } from './ecrans/Sourates';
import { Telechargement } from './ecrans/Telechargement';
import { APK_ADRESSE } from './config';
import { arreterExtrait, basculer, brancherMedia, sauter } from './lecteur';
import { aller, changer, lireEtat, regler, useEtat } from './etat';
import { demarrerMajs } from './majs';
import { relire } from './telechargements';
import { brancherWidgets } from './widgets';

function App() {
  const e = useEtat(), [largeur, setLargeur] = useState(innerWidth);
  useEffect(() => { const f = () => setLargeur(innerWidth); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { if (e.ecran !== 'qari') arreterExtrait(); }, [e.ecran]);
  return (
    <main className="app">
      {e.ecran === 'qari' && <Choix />}
      {e.ecran === 'telechargement' && <Telechargement />}
      {e.ecran === 'sourates' && <Sourates />}
      {e.ecran === 'lecteur' && <Lecteur largeur={largeur} />}
      {e.ecran === 'plus' && <Plus />}
      {e.maj && e.ecran !== 'lecteur' && <div className="maj" role="status"><span>Une nouvelle version est prête.</span><button className="btn principal petit" onClick={e.maj}>Mettre à jour</button><button className="lien" onClick={() => changer({ maj: null })}>Plus tard</button></div>}
      {e.apk === 'annonce' && !e.maj && (e.ecran === 'sourates' || e.ecran === 'qari') && <div className="maj" role="status"><span>Une nouvelle application est à installer, avec des widgets. Rien n’est effacé.</span><a className="btn principal petit" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none', color: 'var(--nuit)' }} href={APK_ADRESSE} target="_blank" rel="noreferrer" onClick={() => setTimeout(() => { changer({ apk: 'dispo' }); aller('plus'); }, 300)}>Mettre à jour</a><button className="lien" onClick={() => changer({ apk: 'dispo' })}>Plus tard</button></div>}
    </main>
  );
}

addEventListener('keydown', (k) => {
  if (lireEtat().ecran !== 'lecteur' || (k.target as HTMLElement).closest('input, textarea')) return;
  if (k.code === 'Space') { if ((k.target as HTMLElement).closest('button')) return; k.preventDefault(); basculer(); }
  else if (k.code === 'ArrowLeft') sauter(-1);
  else if (k.code === 'ArrowRight') sauter(1);
  else if (k.code === 'Escape') changer({ panneau: '', epure: false });
});

const racine = createRoot(document.getElementById('root')!);
async function demarrer() {
  await chargerCoran();
  await relire();
  const fond = await coffre.lire<Blob>('divers', 'fond').catch(() => undefined);
  if (fond) changer({ perso: { url: URL.createObjectURL(fond), video: fond.type.startsWith('video/') } });
  else if (lireEtat().reglages.decor === 'perso') regler({ decor: 'nuit' });
  if (lireEtat().ecran === 'lecteur') changer({ ecran: 'sourates' });
  racine.render(<StrictMode><App /></StrictMode>);
  brancherMedia();
  brancherWidgets().catch(() => { /* l'application marche sans */ });
  // L'ancienne version proposait un compte : on efface sa session gardée sur l'appareil.
  localStorage.removeItem('tilawa-session'); localStorage.removeItem('tilawa-compte');
  // Compteur d'écoute anonyme, en ligne quelques minutes le 27/12/2026 puis retiré.
  localStorage.removeItem('tilawa-ecoutes');
  void demarrerMajs();
}
demarrer().catch(() => racine.render(<main className="app panne"><h1>Tilawa ne démarre pas</h1><p>Vérifiez votre connexion, puis rechargez la page.</p><button className="btn principal" onClick={() => location.reload()}>Recharger</button></main>));
