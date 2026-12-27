import '@fontsource-variable/instrument-sans';
import '../style.css';
import './admin.css';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { chargerCoran, CORAN } from '../coran';
import { nomDe, QARIS } from '../qaris';

interface Total { ecoutes: number; secondes: number }
interface Ligne extends Total { cle: string | number }
interface Stats { debut: string | null; jours: Ligne[]; sourates: Ligne[]; qaris: Ligne[]; plateformes: Ligne[] }

const PERIODES: [number, string][] = [[7, '7 jours'], [30, '30 jours'], [90, '90 jours'], [0, 'Tout']];
const JOUR = 86_400_000;
const nombre = (n: number, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
function duree(s: number) {
  if (s < 60) return `${Math.round(s)} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${nombre(Math.floor(m / 60))} h ${String(m % 60).padStart(2, '0')}`;
}
const dateDe = (j: string, long = false) => new Date(`${j}T00:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC', day: 'numeric', month: long ? 'long' : 'short', ...(long ? { weekday: 'long' } : {}) });
const nomSourate = (c: Ligne['cle']) => { const s = CORAN[Number(c) - 1]; return s ? `${s.numero}. ${s.translitteration}` : String(c); };
const nomQari = (c: Ligne['cle']) => { const q = QARIS.find((x) => x.cle === c); return q ? nomDe(q) : String(c); };
const nomPlateforme = (c: Ligne['cle']) => (c === 'android' ? 'Application Android' : 'Site web');

/** Tous les jours de la période, même sans écoute : sinon les moyennes seraient trop hautes. */
function remplir(s: Stats, periode: number): (Total & { jour: string })[] {
  if (!s.debut) return [];
  const auj = Date.parse(new Date().toISOString().slice(0, 10)), par = new Map(s.jours.map((l) => [String(l.cle), l]));
  const fin = Math.max(auj, ...s.jours.map((l) => Date.parse(String(l.cle))));
  const de = Math.max(Date.parse(s.debut), periode ? auj - (periode - 1) * JOUR : 0), r = [];
  for (let t = de; t <= fin; t += JOUR) { const jour = new Date(t).toISOString().slice(0, 10), l = par.get(jour); r.push({ jour, ecoutes: l?.ecoutes ?? 0, secondes: l?.secondes ?? 0 }); }
  return r;
}

function Graphe({ jours }: { jours: (Total & { jour: string })[] }) {
  const ref = useRef<HTMLDivElement>(null), [l, setL] = useState(600), [vu, setVu] = useState(-1);
  useEffect(() => { const ro = new ResizeObserver(([x]) => setL(x!.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const G = 52, H = 190, max = Math.max(...jours.map((j) => j.secondes), 60);
  const pas = [60, 300, 600, 900, 1800, 3600, 7200, 18_000, 36_000].find((p) => max / p <= 4) ?? Math.ceil(max / 4 / 36_000) * 36_000;
  const haut = Math.ceil(max / pas) * pas, y = (s: number) => 10 + (H - 10) * (1 - s / haut);
  const c = (l - G) / jours.length, b = Math.max(1, Math.min(24, c - 2)), etiq = Math.max(1, Math.ceil(jours.length / Math.max(2, Math.floor((l - G) / 80))));
  const v = jours[vu];
  return (
    <div className="graphe" ref={ref} onPointerLeave={() => setVu(-1)}>
      <svg role="group" aria-label="Temps d’écoute par jour">
        {Array.from({ length: Math.round(haut / pas) + 1 }, (_, i) => i * pas).map((s) => <g key={s}><line className="grille" x1={G} x2={l} y1={y(s)} y2={y(s)} /><text x={G - 8} y={y(s) + 4} textAnchor="end">{s ? duree(s) : '0'}</text></g>)}
        {jours.map((j, i) => {
          const x = G + i * c + (c - b) / 2, h = H - y(j.secondes), r = Math.min(4, b / 2, h);
          return <g key={j.jour} tabIndex={0} role="img" aria-label={`${dateDe(j.jour, true)} : ${duree(j.secondes)}, ${nombre(j.ecoutes)} écoutes`} onPointerEnter={() => setVu(i)} onFocus={() => setVu(i)} onBlur={() => setVu(-1)}>
            <rect x={G + i * c} y={0} width={c} height={H} fill="transparent" />
            {h > 0 && <path className="baton" d={`M${x},${H}v${-(h - r)}q0,${-r} ${r},${-r}h${b - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />}
            {i % etiq === 0 && <text x={G + (i + 0.5) * c} y={H + 20} textAnchor="middle">{dateDe(j.jour)}</text>}
          </g>;
        })}
      </svg>
      {v && <div className="bulle" style={{ left: Math.max(90, Math.min(l - 90, G + (vu + 0.5) * c)) }}><b>{duree(v.secondes)}</b>{nombre(v.ecoutes)} écoute{v.ecoutes > 1 ? 's' : ''}, {dateDe(v.jour)}</div>}
    </div>
  );
}

function Rang({ titre, tete, lignes, nom, jours }: { titre: string; tete: string; lignes: Ligne[]; nom: (c: Ligne['cle']) => string; jours: number }) {
  const [tout, setTout] = useState(false), max = Math.max(1, ...lignes.map((l) => l.secondes));
  return (
    <section className="carte"><h2>{titre}</h2>
      <table className="rang"><thead><tr><th>{tete}</th><th>Écoutes</th><th>Durée</th><th>Par jour</th></tr></thead>
        <tbody>{(tout ? lignes : lignes.slice(0, 10)).map((l) => <tr key={l.cle}><td>{nom(l.cle)}<span className="jauge" style={{ width: `${(l.secondes / max) * 100}%` }} /></td><td>{nombre(l.ecoutes)}</td><td>{duree(l.secondes)}</td><td>{duree(l.secondes / jours)}</td></tr>)}</tbody></table>
      {lignes.length > 10 && <button className="lien" onClick={() => setTout(!tout)}>{tout ? 'Voir moins' : `Voir les ${lignes.length}`}</button>}
    </section>
  );
}

function Tableau({ s, periode }: { s: Stats; periode: number }) {
  const jours = remplir(s, periode), n = Math.max(1, jours.length);
  const ecoutes = s.jours.reduce((t, l) => t + l.ecoutes, 0), secondes = s.jours.reduce((t, l) => t + l.secondes, 0);
  if (!s.debut || !jours.length || !secondes) return <section className="carte"><h2>Aucune écoute pour cette période</h2><p>Une écoute apparaît ici après 10 secondes de lecture. L’envoi se fait dans les minutes qui suivent.</p></section>;
  return <>
    <div className="tuiles">
      <div className="tuile"><span>Temps écouté</span><b>{duree(secondes)}</b></div>
      <div className="tuile"><span>Écoutes</span><b>{nombre(ecoutes)}</b></div>
      <div className="tuile"><span>Moyenne par jour</span><b>{duree(secondes / n)}</b><span>{nombre(ecoutes / n, 1)} écoute{ecoutes / n >= 2 ? 's' : ''}</span></div>
      <div className="tuile"><span>Moyenne par écoute</span><b>{ecoutes ? duree(secondes / ecoutes) : '–'}</b></div>
    </div>
    <section className="carte"><h2>Temps d’écoute par jour</h2><Graphe jours={jours} />
      <details><summary>Voir en tableau</summary><table className="rang"><thead><tr><th>Jour</th><th>Écoutes</th><th>Durée</th></tr></thead><tbody>{[...jours].reverse().map((j) => <tr key={j.jour}><td>{dateDe(j.jour, true)}</td><td>{nombre(j.ecoutes)}</td><td>{duree(j.secondes)}</td></tr>)}</tbody></table></details></section>
    <div className="deux">
      <Rang titre="Sourates" tete="Sourate" lignes={s.sourates} nom={nomSourate} jours={n} />
      <div className="pile12" style={{ gap: 20 }}><Rang titre="Récitateurs" tete="Récitateur" lignes={s.qaris} nom={nomQari} jours={n} /><Rang titre="Site ou Android" tete="Où" lignes={s.plateformes} nom={nomPlateforme} jours={n} /></div>
    </div>
    <p className="aide">Comptage commencé le {new Date(s.debut).toLocaleDateString('fr-FR', { timeZone: 'UTC', dateStyle: 'long' })}. Les moyennes portent sur {n} jour{n > 1 ? 's' : ''}, y compris ceux sans écoute. Totaux anonymes : le nombre de personnes n’est pas connu.</p>
  </>;
}

// Gardé le temps de l'onglet seulement.
const CLE = 'tilawa-admin';
function Admin() {
  const [mdp, setMdp] = useState(sessionStorage.getItem(CLE) ?? ''), [periode, setPeriode] = useState(30), [tour, setTour] = useState(0);
  const [recu, setRecu] = useState<{ s: Stats; periode: number } | null>(null), [erreur, setErreur] = useState(''), [charge, setCharge] = useState(false);
  useEffect(() => {
    if (!mdp) return;
    const stop = new AbortController();
    setCharge(true); setErreur('');
    fetch(`/api/admin/stats?jours=${periode}`, { headers: { authorization: `Bearer ${encodeURIComponent(mdp)}` }, signal: stop.signal }).then(async (r) => {
      const c = await r.json() as Stats & { erreur?: string };
      if (r.status === 401) { sessionStorage.removeItem(CLE); setMdp(''); setRecu(null); }
      if (!r.ok) throw new Error(c.erreur);
      sessionStorage.setItem(CLE, mdp);
      setRecu({ s: c, periode }); setCharge(false);
    }).catch((e: Error) => { if (!stop.signal.aborted) { setCharge(false); setErreur(e.name === 'Error' && e.message ? e.message : 'Le serveur ne répond pas. Réessayez dans un instant.'); } });
    return () => stop.abort();
  }, [mdp, periode, tour]);

  if (!recu) return (
    <main className="adm-entree"><form className="carte" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setMdp(String(new FormData(e.currentTarget).get('mdp'))); setTour(tour + 1); }}>
      <h2>Écoutes de Tilawa</h2>
      <label className="pile8" style={{ outline: 0 }}>Mot de passe<input className="adm-champ" type="password" name="mdp" autoComplete="current-password" required autoFocus /></label>
      <button className="btn principal" disabled={charge}>{charge ? 'Un instant…' : 'Entrer'}</button>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </form></main>
  );
  return (
    <main className="adm">
      <header className="adm-tete"><h1>Écoutes</h1><div className="puces">
        {PERIODES.map(([n, nom]) => <button key={n} className={`puce petite${periode === n ? ' on' : ''}`} aria-pressed={periode === n} onClick={() => setPeriode(n)}>{nom}</button>)}
        <button className="lien" disabled={charge} onClick={() => setTour(tour + 1)}>{charge ? 'Un instant…' : 'Actualiser'}</button>
        <button className="lien" onClick={() => { sessionStorage.removeItem(CLE); setMdp(''); setRecu(null); }}>Sortir</button>
      </div></header>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <Tableau s={recu.s} periode={recu.periode} />
    </main>
  );
}

const racine = createRoot(document.getElementById('root')!);
chargerCoran().catch(() => { /* les numéros suffisent */ }).finally(() => racine.render(<Admin />));
