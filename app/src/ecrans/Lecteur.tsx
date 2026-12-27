import { useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { coffre } from '../coffre';
import { Decor, EffetsFond, mouvementReduit, TEINTES, Vignette } from '../commun';
import { chiffresArabes, CORAN, horloge } from '../coran';
import { DECORS } from '../decors';
import { aller, changer, regler, useEtat, type Panneau, type Reglages } from '../etat';
import { D, PAUSE, PLAY, Plein, Precedent, Suivant, Trait } from '../icones';
import { basculer, placer, sauter, vitesse } from '../lecteur';
import { basculerLangue, LANGUES } from './Telechargement';

const OUTILS: [Exclude<Panneau, ''>, string, string][] = [['fond', 'Fond', D.fond], ['titres', 'Titres', D.titres], ['lumiere', 'Lumière', D.lumiere]];
const VITESSES = [0.75, 1, 1.25, 1.5];

/** Mots d'une ligne, de `a` à `z` ; `cur` est le mot récité, -1 pour éclairer tout le verset. */
function Mots({ liste, a, z, cur, principal, loin, r }: { liste: string[]; a: number; z: number; cur: number; principal: boolean; loin: number; r: Reglages }) {
  const [, c, rgb] = TEINTES[r.teinte]!, tout = r.lumiere === 'verset' || (r.lumiere === 'mot' && cur < 0);
  return liste.slice(a, z).map((m, j) => {
    const i = a + j, vif = (tout && principal) || (r.lumiere === 'mot' && i === cur);
    const s: CSSProperties = {
      color: vif ? c : r.lumiere !== 'mot' || cur < 0 || i < cur ? '#F4F6FD' : `rgba(238,241,251,${loin})`,
      textShadow: vif && principal ? `0 0 ${10 + r.halo * 0.26}px rgba(${rgb},.8)` : '0 1px 14px rgba(6,10,28,.75)',
    };
    return <span key={i} className="mot" data-cur={principal && (i === cur || (tout && j === 0)) ? '1' : undefined} style={s}>{m}</span>;
  });
}

export function Lecteur({ largeur }: { largeur: number }) {
  const e = useEtat(), r = e.reglages, S = CORAN[e.sourate - 1]!, ph = largeur < 640, dk = largeur >= 1024;
  const scene = useRef<HTMLDivElement>(null), halo = useRef<HTMLDivElement>(null);
  const v = e.versets[e.i], tx = v?.n ? e.textes : null, i = (v?.n ?? 1) - 1;
  const ligne = (l: string) => (!tx ? undefined : l === 'ph' ? tx.phonetique[i] : l === 'fr' ? tx.fr[i]?.split(/\s+/) : tx.en[i]?.split(/\s+/));
  const montrees = r.langues.filter((l) => l === 'ar' || ligne(l)?.length);
  const princ = montrees.includes('ar') || !montrees.length ? 'ar' : LANGUES.map((l) => l[0]).find((l) => montrees.includes(l))!;
  // Les longs versets sont découpés en plusieurs pages, qui avancent avec la récitation.
  const N = v?.ar.length ?? 1, K = Math.ceil(N / (ph ? 7 : dk ? 11 : 9)), Z = Math.ceil(N / K);
  const k = e.mot >= 0 ? e.mot : v ? Math.max(0, Math.min(N - 1, Math.floor((e.temps - v.de) / (v.a - v.de) * N))) : 0;
  const page = Math.floor(k / Z), ouvert = !!e.panneau && !e.epure;
  const voisins = r.place === 'centre' && !ph && (dk || !ouvert) && princ === 'ar' && !e.epure;

  useLayoutEffect(() => {
    const poser = () => {
      const g = halo.current, mot = scene.current?.querySelector<HTMLElement>('[data-cur="1"]');
      if (!g) return;
      if (!mot || r.lumiere === 'off') { g.style.opacity = '0'; return; }
      const tout = r.lumiere === 'verset' || e.mot < 0, b = tout ? mot.parentElement! : mot;
      g.style.transform = `translate(${b.offsetLeft + b.offsetWidth / 2}px,${b.offsetTop + b.offsetHeight / 2}px) scale(${tout ? 2.6 : 1})`;
      g.style.opacity = String(r.halo / 100);
    };
    poser();
    void document.fonts.ready.then(poser);
  }, [e.i, e.mot, page, r, largeur, e.versets, e.textes, ouvert]);

  const rgb = TEINTES[r.teinte]![2], part = e.duree ? e.temps / e.duree : 0;
  const etiquette = !v ? (e.charge ? 'Chargement…' : `${S.versets.length} versets`) : v.n ? `Verset ${v.n} sur ${S.versets.length}` : 'Basmala';
  const outils = OUTILS.map(([id, nom, d]) => <button key={id} className={`outil${e.panneau === id ? ' on' : ''}`} aria-expanded={e.panneau === id} onClick={() => changer({ panneau: e.panneau === id ? '' : id })}><Trait d={d} t={ph ? 18 : 20} /><span>{nom}</span></button>);

  return (
    <div className={`lecteur${ouvert ? ' ouvert' : ''}${r.place === 'bas' ? ' en-bas' : ''}`}>
      <Decor id={r.decor === 'perso' ? 'nuit' : r.decor} anime={e.joue && r.decor !== 'perso'} />
      {r.decor === 'perso' && e.perso && (e.perso.video ? <video className="plein" src={e.perso.url} autoPlay loop muted playsInline /> : <img className="plein" src={e.perso.url} alt="" />)}
      {r.effets !== 'off' && <EffetsFond id={r.decor} force={r.effets === 'vif' ? 1 : .55} rgb={TEINTES[r.teinte]![2]} anime={e.joue} verset={`${e.sourate}:${e.i}`} mot={k} />}
      <div className="plein" style={{ background: `rgba(8,12,32,${r.assombrir / 100})` }} />

      <div className="scene"><div className="scene-dedans" ref={scene}>
        <div ref={halo} className="halo" aria-hidden="true" style={{ background: `radial-gradient(closest-side, rgba(${rgb},.55), rgba(${rgb},.16) 52%, rgba(${rgb},0))` }} />
        {voisins && <button className="voisin" onClick={() => sauter(-1)} aria-label="Verset précédent" lang="ar" dir="rtl">{e.versets[e.i - 1]?.ar.join(' ')}</button>}
        {v && (montrees.includes('ar') || !montrees.length) && <p lang="ar" dir="rtl" className="arabe" style={{ fontSize: (ph ? 34 : dk ? 62 : 48) * r.taille / 100 }}>
          <Mots liste={v.ar} a={page * Z} z={(page + 1) * Z} cur={e.mot} principal={princ === 'ar'} loin={.62} r={r} />
          {page === K - 1 && v.n > 0 && <span className="fin">{'\u06DD' + chiffresArabes(v.n)}</span>}
        </p>}
        {LANGUES.filter(([l]) => l !== 'ar' && montrees.includes(l)).map(([l, , code]) => {
          const L = ligne(l)!, gros = princ === l;
          const taille = (gros ? (ph ? 28 : dk ? 46 : 36) : l === 'ph' ? (ph ? 16 : 19) : ph ? 19 : dk ? 25 : 22) * r.taille / 100;
          // La phonétique suit les mêmes mots que l'arabe ; les traductions avancent en proportion.
          const au = e.mot < 0 ? -1 : l === 'ph' && L.length === N ? e.mot : Math.min(L.length - 1, Math.ceil(L.length * (k + 1) / N) - 1);
          return <p key={l} lang={code} className="sous-titre" style={{ fontSize: taille, fontWeight: gros ? 500 : 400, fontStyle: l === 'ph' ? 'italic' : 'normal' }}><Mots liste={L} a={Math.floor(L.length * page / K)} z={Math.floor(L.length * (page + 1) / K)} cur={au} principal={gros} loin={.68} r={r} /></p>;
        })}
        {e.erreur && <p className="erreur" role="alert">{e.erreur} <button className="btn bord petit" onClick={basculer}>Réessayer</button></p>}
        {voisins && <button className="voisin" onClick={() => sauter(1)} aria-label="Verset suivant" lang="ar" dir="rtl">{e.versets[e.i + 1]?.ar.join(' ')}</button>}
      </div></div>

      {e.epure ? <button className="reafficher" onClick={() => changer({ epure: false })} aria-label="Réafficher les commandes" /> : <>
        <header className="lecteur-tete">
          <div className="lecteur-titre">
            <button className="rond sombre" onClick={() => aller('sourates')} aria-label="Retour aux sourates"><Trait d={D.retour} e={2} /></button>
            <div><h1>{S.translitteration}</h1><p>{etiquette}</p></div>
          </div>
          <div className="lecteur-outils">{!ph && outils}<button className="rond sombre" onClick={() => changer({ epure: true, panneau: '' })} aria-label="Masquer les commandes" title="Masquer les commandes"><Trait d={D.masquer} e={1.8} /></button></div>
        </header>
        <div className="commandes">
          <div className="barre"><span>{horloge(e.temps)}</span><input type="range" min="0" max="1000" value={Math.round(part * 1000)} onChange={(x) => placer(Number(x.target.value) / 1000)} aria-label="Position dans la sourate" aria-valuetext={`${horloge(e.temps)} sur ${horloge(e.duree)}`} style={{ '--part': `${part * 100}%` } as CSSProperties} /><span>{horloge(e.duree)}</span></div>
          <div className="boutons">
            <button className={`commande${e.repete ? ' on' : ''}`} aria-pressed={e.repete} onClick={() => changer({ repete: !e.repete })} aria-label="Répéter le verset" title="Répéter le verset"><Trait d={D.repeter} t={22} v={22} e={1.8} /></button>
            <button className="commande" onClick={() => sauter(-1)} aria-label="Verset précédent"><Precedent /></button>
            <button className={`rond jouer grand${e.charge ? ' charge' : ''}`} onClick={basculer} aria-label={e.joue ? 'Pause' : 'Lecture'}><Plein d={e.joue ? PAUSE : PLAY} t={26} /></button>
            <button className="commande" onClick={() => sauter(1)} aria-label="Verset suivant"><Suivant /></button>
            <button className="commande" aria-label={`Vitesse ${String(r.vitesse).replace('.', ',')}, changer`} onClick={() => { const n = VITESSES[(VITESSES.indexOf(r.vitesse) + 1) % 4]!; regler({ vitesse: n }); vitesse(n); }}>×{String(r.vitesse).replace('.', ',')}</button>
          </div>
          {ph && <div className="outils-bas">{outils}</div>}
        </div>
      </>}
      {ouvert && <Volet nom={e.panneau} notes={[tx?.notesFr[i], tx?.notesEn[i]].filter((n, j) => n && r.langues.includes(j ? 'en' : 'fr')) as string[]} />}
    </div>
  );
}

function Segments<T extends string>({ choix, valeur, quand }: { choix: [T, string][]; valeur: T; quand: (v: T) => void }) {
  return <div className="segments" style={{ gridTemplateColumns: `repeat(${choix.length}, minmax(0, 1fr))` }}>{choix.map(([v, nom]) => <button key={v} aria-pressed={v === valeur} className={v === valeur ? 'on' : ''} onClick={() => quand(v)}>{nom}</button>)}</div>;
}
const Curseur = ({ nom, min, max, valeur, quand }: { nom: string; min: number; max: number; valeur: number; quand: (n: number) => void }) =>
  <label className="curseur"><span>{nom}</span><input type="range" min={min} max={max} value={valeur} onChange={(x) => quand(Number(x.target.value))} style={{ '--part': `${(valeur - min) / (max - min) * 100}%` } as CSSProperties} /></label>;

function Volet({ nom, notes }: { nom: Panneau; notes: string[] }) {
  const e = useEtat(), r = e.reglages, [souci, setSouci] = useState('');
  const importer = async (x: ChangeEvent<HTMLInputElement>) => {
    const f = x.target.files?.[0];
    if (!f) return;
    if (!/^(image|video)\//.test(f.type)) return setSouci('Choisissez une photo ou une vidéo.');
    if (e.perso) URL.revokeObjectURL(e.perso.url);
    changer({ perso: { url: URL.createObjectURL(f), video: f.type.startsWith('video/') } });
    regler({ decor: 'perso' });
    setSouci('');
    await coffre.ecrire('divers', 'fond', f).catch(() => setSouci('Ce fond ne sera pas gardé : il prend trop de place.'));
  };
  return (
    <aside className="volet" aria-label={nom}>
      <div className="volet-tete"><h2>{{ fond: 'Fond de la vidéo', titres: 'Titres', lumiere: 'Lumière du verset', '': '' }[nom]}</h2><button className="rond clair" onClick={() => changer({ panneau: '' })} aria-label="Fermer"><Trait d={D.fermer} t={16} e={2.4} /></button></div>
      {nom === 'fond' && <>
        <div className="decors">{DECORS.map(([id, n]) => <button key={id} aria-pressed={r.decor === id} className={r.decor === id ? 'on' : ''} onClick={() => regler({ decor: id })}><Vignette id={id} /><span>{n}</span></button>)}</div>
        {e.perso && r.decor !== 'perso' && <button className="btn bord petit" onClick={() => regler({ decor: 'perso' })}>Revenir à mon fond</button>}
        <label className="importer"><Trait d={D.plus} t={18} e={2} /><span>{r.decor === 'perso' ? 'Changer mon fond' : 'Importer ma vidéo ou ma photo'}</span><input type="file" accept="video/*,image/*" onChange={(x) => void importer(x)} /></label>
        {souci && <p className="erreur">{souci}</p>}
        <div className="curseur"><span>Effets pendant la récitation</span><Segments choix={[['off', 'Sans'], ['doux', 'Doux'], ['vif', 'Intenses']]} valeur={r.effets} quand={(effets) => regler({ effets })} /></div>
        {r.effets !== 'off' && mouvementReduit() && <p className="aide">Votre appareil demande de réduire les animations : les effets restent éteints.</p>}
        <Curseur nom="Assombrir le fond" min={0} max={80} valeur={r.assombrir} quand={(assombrir) => regler({ assombrir })} />
      </>}
      {nom === 'titres' && <>
        <div>{LANGUES.map(([l, n]) => { const on = r.langues.includes(l); return <button key={l} className="bascule" role="switch" aria-checked={on} onClick={() => basculerLangue(r.langues, l)}><span><b>{n}</b><span>{l !== 'ar' && !e.textes ? 'Se charge avec la sourate' : on ? 'Affiché' : 'Masqué'}</span></span><i /></button>; })}</div>
        <Curseur nom="Taille du texte" min={70} max={140} valeur={r.taille} quand={(taille) => regler({ taille })} />
        <Segments choix={[['centre', 'Au centre'], ['bas', 'En sous-titres']]} valeur={r.place} quand={(place) => regler({ place })} />
        {notes.length > 0 && <div className="notes"><h3>Notes du traducteur</h3>{notes.map((n, i) => <p key={i}>{n}</p>)}</div>}
      </>}
      {nom === 'lumiere' && <>
        <Segments choix={[['mot', 'Mot à mot'], ['verset', 'Verset'], ['off', 'Éteinte']]} valeur={r.lumiere} quand={(lumiere) => regler({ lumiere })} />
        <div className="teintes">{TEINTES.map(([n, c], i) => <button key={n} aria-pressed={r.teinte === i} className={r.teinte === i ? 'on' : ''} onClick={() => regler({ teinte: i })}><i style={{ background: c, boxShadow: `0 0 18px ${c}` }} /><span>{n}</span></button>)}</div>
        <Curseur nom="Intensité du halo" min={0} max={100} valeur={r.halo} quand={(halo) => regler({ halo })} />
        {!!e.versets.length && e.versets.every((v) => !v.mots) && <p className="aide">Ce qari n’a pas de minutage mot à mot : la lumière suit le verset entier.</p>}
      </>}
    </aside>
  );
}
