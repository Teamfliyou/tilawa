import { useState } from 'react';
import { Decor, Portrait, TEINTES } from '../commun';
import { CORAN, norm, passagesDuJuz } from '../coran';
import { aller, changer, useEtat } from '../etat';
import { D, Logo, Loupe, PAUSE, PLAY, Plein, Trait } from '../icones';
import { basculer, ouvrir } from '../lecteur';
import { nomDe, qariDe } from '../qaris';
import { telecharger } from '../telechargements';

const ETOILE = (() => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 21.5 : 28; d += (i ? 'L' : 'M') + (30 + r * Math.sin(a)).toFixed(1) + ' ' + (30 - r * Math.cos(a)).toFixed(1); } return d + 'z'; })();
const FILTRES = ['Toutes', 'Mecquoises', 'Médinoises', 'Juz', 'Favoris', 'Hors ligne'];
const JUZ = 3;
// Gardé hors du composant : on retrouve sa liste en revenant du lecteur.
let dernier = { filtre: 0, juz: 0 };

export function Sourates() {
  const e = useEtat(), q = qariDe(e.qari);
  const [cherche, setCherche] = useState(''), [{ filtre, juz }, setVue] = useState(dernier);
  const montrer = (f: number, j = 0) => { dernier = { filtre: f, juz: j }; setVue(dernier); };
  const p = e.position, S = CORAN[(p?.sourate ?? 1) - 1]!, actif = !!e.versets.length, c = cherche.trim(), nq = norm(c);
  const passages = filtre === JUZ && juz ? passagesDuJuz(juz) : [];
  const lancer = (n: number, verset: number) => { void ouvrir(n, verset > 1 ? verset : 0); aller('lecteur'); };
  const ouvrirLecteur = (n: number) => {
    // Dans un juz, on part de son premier verset, sauf si la position gardée est déjà dedans.
    const x = passages.find((y) => y.sourate === n);
    if (x && !(p?.sourate === n && p.verset <= x.a && (p.verset >= x.de || x.de === 1))) return lancer(n, x.de);
    if (actif && n === e.sourate) { if (!e.joue) basculer(); } else void ouvrir(n, p?.sourate === n ? p.verset : 0);
    aller('lecteur');
  };
  const lignes = CORAN.filter((s) => (!c || (!!nq && (norm(s.translitteration + ' ' + s.francais).includes(nq) || norm(s.arabe).includes(nq))) || String(s.numero) === c)
    && [true, s.type === 'mecquoise', s.type !== 'mecquoise', !juz || passages.some((x) => x.sourate === s.numero), e.favoris.includes(s.numero), !!e.locaux[`${e.qari}:${s.numero}`]][filtre]);
  const vide = c ? passages.length ? `Aucune sourate du juz ${juz} ne correspond.` : 'Aucune sourate ne correspond. Essayez un numéro de 1 à 114.' : filtre === 4 ? 'Touchez le cœur d’une sourate pour la retrouver ici.' : 'Touchez la flèche d’une sourate pour l’écouter sans connexion.';
  return (
    <>
      <div className="biblio"><div className="biblio-dedans">
        <header className="biblio-tete">
          <Logo />
          <label className="recherche"><Loupe /><input type="search" value={cherche} onChange={(x) => setCherche(x.target.value)} aria-label="Chercher une sourate" placeholder="Nom, numéro ou الاسم" /></label>
          <div className="biblio-droite">
            <button className="pilule" onClick={() => aller('qari')} aria-label={`Changer de qari, actuel : ${q.nom}`}><Portrait qari={q} taille={38} /><span className="long">{nomDe(q)}</span><span className="court">{nomDe(q).split(' ').at(-1)}</span></button>
            <button className="rond bord" onClick={() => aller('plus')} aria-label="Réglages, stockage et à propos"><Trait d={D.menu} /></button>
          </div>
        </header>

        <section className="heros">
          <Decor id="nuit" anime={false} />
          <div className="heros-texte">
            <div><h1>{S.translitteration}</h1><p>{S.francais} · {p ? (p.verset ? `verset ${p.verset} sur ${S.versets.length}` : 'au début') : `${S.versets.length} versets`}</p></div>
            <button className="btn principal rond-long" onClick={() => ouvrirLecteur(S.numero)}><Plein d={PLAY} t={15} />{p ? 'Reprendre' : 'Écouter'}</button>
          </div>
          <span lang="ar" dir="rtl" className="heros-arabe">{S.arabe}</span>
        </section>

        <section className="pile8">
          <div className="puces">{FILTRES.map((f, i) => <button key={f} className={`puce petite${filtre === i ? ' on' : ''}`} aria-pressed={filtre === i} onClick={() => montrer(i)}>{f}</button>)}</div>
          {filtre === JUZ && !juz && !c && <div className="juz-grille">{Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
            const x = passagesDuJuz(j)[0]!;
            return <button key={j} className="juz" onClick={() => montrer(JUZ, j)}><b>Juz {j}</b><span>{CORAN[x.sourate - 1]!.translitteration}, v.{'\u00a0'}{x.de}</span></button>;
          })}</div>}
          {!!passages.length && <div className="juz-tete">
            <button className="rond bord" onClick={() => montrer(JUZ)} aria-label="Revenir à la liste des juz"><Trait d={D.retour} /></button>
            <h2>Juz {juz}</h2>
            <button className="btn principal rond-long" onClick={() => lancer(passages[0]!.sourate, passages[0]!.de)}><Plein d={PLAY} t={15} />Écouter</button>
          </div>}
          {(filtre !== JUZ || !!juz || !!c) && <div className="lignes">
            {lignes.map((s) => {
              const x = passages.find((y) => y.sourate === s.numero), partiel = x && (x.de > 1 || x.a < s.versets.length);
              const ici = p?.sourate === s.numero, fav = e.favoris.includes(s.numero), teinte = TEINTES[e.reglages.teinte]![1];
              const la = !!e.locaux[`${e.qari}:${s.numero}`], t = e.tel?.cle === e.qari ? e.tel : null, vient = !!t?.actif && t.sourate === s.numero, attend = !!t?.actif && !vient && t.file.includes(s.numero);
              return (
                <div className="ligne" key={s.numero}>
                  <button className="ligne-ouvrir" onClick={() => ouvrirLecteur(s.numero)}>
                    <span className="numero"><svg viewBox="0 0 60 60" fill={ici ? teinte : 'none'} stroke={ici ? teinte : 'rgba(201,213,255,.5)'} strokeWidth="1.6" aria-hidden="true"><path d={ETOILE} /></svg><span style={{ color: ici ? '#0E1736' : undefined }}>{s.numero}</span></span>
                    <span className="ligne-noms"><b>{s.translitteration}</b><span>{s.francais} · {partiel ? `versets ${x.de} à ${x.a}` : `${s.versets.length}\u00a0versets`}</span></span>
                    <span lang="ar" dir="rtl" className="ligne-arabe">{s.arabe}</span>
                  </button>
                  <button className={`icone${la ? ' la' : ''}`} disabled={la || vient || attend} onClick={() => void telecharger(e.qari, [s.numero])} aria-label={la ? `${s.translitteration} est sur l’appareil` : vient || attend ? `${s.translitteration} arrive` : `Télécharger ${s.translitteration}`}>
                    {vient ? <svg width="20" height="20" viewBox="0 0 20 20" fill="none" strokeWidth="2.2" aria-hidden="true"><circle cx="10" cy="10" r="7.5" stroke="rgba(201,213,255,.25)" /><circle cx="10" cy="10" r="7.5" stroke="#F5CB6B" pathLength="1" strokeDasharray={`${t.part} 1`} transform="rotate(-90 10 10)" /></svg> : <span style={{ opacity: attend ? .35 : 1 }}><Trait d={la ? D.pris : D.prendre} t={18} /></span>}
                  </button>
                  <button className={`icone${fav ? ' fav' : ''}`} aria-pressed={fav} aria-label={(fav ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + s.translitteration} onClick={() => changer({ favoris: fav ? e.favoris.filter((x) => x !== s.numero) : [...e.favoris, s.numero] })}><svg width="20" height="20" viewBox="0 0 20 20" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d={D.coeur} /></svg></button>
                </div>
              );
            })}
          </div>}
          {!lignes.length && <p className="vide">{vide}</p>}
        </section>
      </div></div>
      {actif && <div className="mini">
        <button className="mini-ouvrir" onClick={() => aller('lecteur')}><Portrait qari={q} taille={44} /><span><b>{CORAN[e.sourate - 1]!.translitteration}</b><span>{e.versets[e.i]?.n ? `Verset ${e.versets[e.i]!.n} sur ${CORAN[e.sourate - 1]!.versets.length}` : 'Basmala'}</span></span><span lang="ar" dir="rtl" className="mini-arabe">{CORAN[e.sourate - 1]!.arabe}</span></button>
        <button className="rond jouer" onClick={basculer} aria-label={e.joue ? 'Pause' : 'Lecture'}><Plein d={e.joue ? PAUSE : PLAY} t={18} /></button>
      </div>}
    </>
  );
}
