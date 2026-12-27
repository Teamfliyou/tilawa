import { useEffect, useRef } from 'react';
import { dessiner } from './decors';
import { Effets } from './effets';
import { nomDe, type Qari } from './qaris';

export const TEINTES: [string, string, string][] = [['Or', '#F5CB6B', '245,203,107'], ['Lune', '#BFD4FF', '191,212,255'], ['Menthe', '#8FE6C4', '143,230,196'], ['Rose', '#FFB3C1', '255,179,193']];

/** Portrait découpé dans l'étoile à huit branches ; la lettre arabe s'il n'y a pas de photo. */
export function Portrait({ qari, taille }: { qari: Qari; taille: number }) {
  return (
    <span className="portrait" style={{ width: taille, height: taille, background: qari.teinte }}>
      {qari.photo
        ? <img src={`/qaris/${qari.cle}.webp`} alt={`Portrait de ${nomDe(qari)}`} draggable={false} />
        : <span lang="ar" style={{ fontSize: taille * 0.42 }}>{qari.lettre}</span>}
    </span>
  );
}

/** Décor sur toute la surface. `anime` : bouge pendant la lecture. */
export function Decor({ id, anime }: { id: string; anime: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), t = useRef(40);
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!;
    const peindre = () => {
      const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k);
      if (!w || !h) return;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      dessiner(c, id, w, h, t.current);
    };
    const ro = new ResizeObserver(peindre);
    ro.observe(el);
    peindre();
    let raf = 0, avant = 0;
    if (anime && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const tour = (ts: number) => {
        raf = requestAnimationFrame(tour);
        if (ts - avant < 33) return;
        t.current += Math.min(0.1, (ts - (avant || ts)) / 1000); avant = ts;
        peindre();
      };
      raf = requestAnimationFrame(tour);
    }
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [id, anime]);
  return <canvas ref={ref} className="plein" aria-hidden="true" />;
}

export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Effets du fond, au rythme de la récitation. À la pause, ils finissent de s'éteindre puis le dessin s'arrête. */
export function EffetsFond({ id, force, rgb, anime, verset, mot }: { id: string; force: number; rgb: string; anime: boolean; verset: string; mot: number }) {
  const ref = useRef<HTMLCanvasElement>(null), effets = useRef<Effets>(null), avant = useRef(verset);
  const fx = (effets.current ??= new Effets());
  useEffect(() => () => fx.vider(), [fx, id]);
  useEffect(() => {
    const nouveau = avant.current !== verset;
    avant.current = verset;
    if (!anime || document.hidden || mouvementReduit()) return;
    if (nouveau) fx.verset(id, rgb);
    fx.mot(id, rgb);
  }, [fx, verset, mot]);
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!;
    let raf = 0, dernier = 0;
    const tour = (ts: number) => {
      raf = requestAnimationFrame(tour);
      if (ts - dernier < 33) return;
      const dt = Math.min(0.1, (ts - (dernier || ts)) / 1000); dernier = ts;
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      fx.avancer(id, rgb, dt, anime);
      fx.dessiner(c, w, h, force);
      if (!anime && fx.vide) cancelAnimationFrame(raf);
    };
    if (!mouvementReduit()) raf = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(raf);
  }, [fx, id, force, rgb, anime]);
  return <canvas ref={ref} className="plein" aria-hidden="true" />;
}

export function Vignette({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => dessiner(ref.current!.getContext('2d')!, id, 200, 124, 12), [id]);
  return <canvas ref={ref} width="200" height="124" aria-hidden="true" />;
}
