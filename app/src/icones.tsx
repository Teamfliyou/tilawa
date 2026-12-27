const T = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
export const PLAY = 'M3 1.5v13L14.5 8z', PAUSE = 'M3 2h3.6v12H3zM9.4 2H13v12H9.4z';

export const Plein = ({ d, t = 16 }: { d: string; t?: number }) => <svg width={t} height={t} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
export const Trait = ({ d, t = 20, v = 20, e = 1.7 }: { d: string; t?: number; v?: number; e?: number }) => <svg width={t} height={t} viewBox={`0 0 ${v} ${v}`} {...T} strokeWidth={e}><path d={d} /></svg>;

export const D = {
  retour: 'M12.5 4 6.5 10l6 6', masquer: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4', fermer: 'M4 4l12 12M16 4 4 16',
  fond: 'M3 4.5h14v11H3zM3 13l4-4 3.5 3.5L13 10l4 4M13.2 7.2h.01', titres: 'M3 4.5h14v11H3zM6 9h3M11.5 9H14M6 12.2h5M13.5 12.2h.5',
  lumiere: 'M10 6.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 1.8v1.8M10 16.4v1.8M1.8 10h1.8M16.4 10h1.8M4.2 4.2l1.3 1.3M14.5 14.5l1.3 1.3M4.2 15.8l1.3-1.3M14.5 5.5l1.3-1.3',
  coeur: 'M10 17S2.5 12.6 2.5 7.3A4 4 0 0 1 10 5.4a4 4 0 0 1 7.5 1.9C17.5 12.6 10 17 10 17z',
  prendre: 'M10 3v10M6 9.5l4 4 4-4M4 17h12', pris: 'M4.5 10.5l3.7 3.7 7.3-8', menu: 'M4 6h12M4 10h12M4 14h12',
  repeter: 'M15 2.5 18 5.5 15 8.5M18 5.5H7A3.5 3.5 0 0 0 3.5 9v1.5M7 19.5 4 16.5 7 13.5M4 16.5h11a3.5 3.5 0 0 0 3.5-3.5v-1.5', plus: 'M10 4v12M4 10h12',
};
export const Precedent = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 5v14L8.5 12zM5 5h2.4v14H5z" /></svg>;
export const Suivant = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5v14l10.5-7zM16.6 5H19v14h-2.4z" /></svg>;
export const Loupe = () => <svg width="18" height="18" viewBox="0 0 18 18" {...T} strokeWidth={1.8}><circle cx="8" cy="8" r="5.5" /><path d="M12.2 12.2 16 16" /></svg>;
export const Onde = () => <svg width="20" height="18" viewBox="0 0 20 18" fill="#F5CB6B" aria-hidden="true">{[[1, 5, 13, 0], [6, 0, 18, -.3], [11, 3, 15, -.15], [16, 7, 11, -.42]].map(([x, y, h, d]) => <rect key={x} className="onde" x={x} y={y} width="3" height={h} rx="1.5" style={{ animationDelay: `${d}s` }} />)}</svg>;
export const Logo = () => <div className="logo"><svg width="26" height="26" viewBox="0 0 40 40" fill="none" stroke="#EEF1FB" strokeWidth="2.4" aria-hidden="true"><rect x="8" y="8" width="24" height="24" /><rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)" /></svg><span>Tilawa</span></div>;
