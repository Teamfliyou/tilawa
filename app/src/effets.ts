/* Effets posés sur le fond pendant la récitation : un petit à chaque mot, un grand à chaque verset.
   Positions en fraction de l'écran, tailles en fraction du petit côté, temps en secondes. */
type C = CanvasRenderingContext2D;
type Forme = 'lueur' | 'eclat' | 'onde' | 'filante' | 'sable' | 'etoile' | 'anneau';
interface Grain { f: Forme; x: number; y: number; vx: number; vy: number; r: number; age: number; vie: number; a: number; rgb: string }

const TAU = Math.PI * 2, MAX = 140;
const LUNE = '244,241,223', SABLE = '255,205,140', BRUME = '235,240,232', PLUIE = '213,227,238', BLEU = '185,200,255';
const h = (a: number, b: number) => a + Math.random() * (b - a);

const halos = new Map<string, HTMLCanvasElement>();
/** Tache de lumière dessinée une fois par couleur, bien plus rapide qu'un dégradé par grain. */
function halo(rgb: string) {
  let s = halos.get(rgb);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 64;
    const c = s.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.3, `rgba(${rgb},.42)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    halos.set(rgb, s);
  }
  return s;
}
/** Étoile à huit branches, aux mêmes mesures que le décor « Géométrie ». */
function etoile(c: C, x: number, y: number, q: number) {
  c.save(); c.translate(x, y);
  for (let k = 0; k < 4; k++) { c.strokeRect(-q, -q, q * 2, q * 2); c.rotate(Math.PI / 8); }
  c.restore();
}

export class Effets {
  private grains: Grain[] = [];
  private attente = 0;
  private vent = 0;
  get vide() { return !this.grains.length; }
  vider() { this.grains = []; this.vent = 0; }

  private semer(f: Forme, g: Partial<Grain>) {
    if (this.grains.length < MAX) this.grains.push({ f, x: .5, y: .5, vx: 0, vy: 0, r: .01, age: 0, vie: 2, a: .7, rgb: LUNE, ...g });
  }
  private poussiere(rgb: string) { this.semer('lueur', { x: h(0, 1), y: h(.35, 1.02), vx: h(-.012, .012), vy: h(-.05, -.02), r: h(.006, .016), vie: h(4, 7), a: h(.35, .75), rgb }); }

  mot(id: string, teinte: string) {
    if (id === 'nuit') this.semer('eclat', { x: h(.03, .97), y: h(.04, .68), r: h(.022, .045), vie: h(1.1, 1.8), a: .95 });
    else if (id === 'ocean') { const y = h(.56, .96), p = (y - .5) * 2; this.semer('onde', { x: .5 + h(-.35, .35), y, r: .06 + p * .2, vie: 2.6, a: .6 }); }
    else if (id === 'dunes') for (let i = 0; i < 3; i++) this.poussiere(SABLE);
    else if (id === 'brume') for (let i = 0; i < 2; i++) this.poussiere(BRUME);
    else if (id === 'pluie') this.semer('onde', { x: h(.03, .97), y: h(.7, .98), r: h(.06, .13), vie: 1.5, a: .7, rgb: PLUIE });
    else if (id === 'zellige') this.semer('etoile', { x: Math.random(), y: Math.random(), vie: 1.9, a: .9, rgb: teinte });
    else for (let i = 0; i < 2; i++) this.poussiere(teinte);
  }

  verset(id: string, teinte: string) {
    if (id === 'nuit') this.semer('filante', { x: h(.05, .5), y: h(.03, .22), vx: h(.5, .7), vy: h(.16, .3), r: .28, vie: 1.5, a: 1 });
    else if (id === 'ocean') {
      this.semer('lueur', { y: .19, r: .42, vie: 4, a: .5 });
      for (let i = 0; i < 4; i++) this.semer('onde', { y: .6 + i * .1, r: .25 + i * .16, vie: 4, a: .6, age: -i * .35 });
    } else if (id === 'dunes') { this.vent = 1; this.semer('lueur', { y: .5, r: .75, vie: 4, a: .3, rgb: SABLE }); }
    else if (id === 'brume') this.semer('lueur', { x: h(.3, .7), y: .1, r: .95, vie: 5, a: .5, rgb: BRUME });
    else if (id === 'pluie') {
      this.semer('lueur', { x: h(.2, .8), y: .5, r: .8, vie: 4, a: .3, rgb: '233,164,95' });
      for (let i = 0; i < 6; i++) this.semer('onde', { x: h(.05, .95), y: h(.7, .98), r: h(.09, .2), vie: 2.2, a: .7, rgb: PLUIE, age: -i * .12 });
    } else if (id === 'zellige') this.semer('anneau', { vie: 3.6, a: .9, rgb: BLEU });
    else this.semer('lueur', { y: .6, r: .9, vie: 4.5, a: .3, rgb: teinte });
  }

  /** `souffle` : la récitation est en cours, de nouveaux grains apparaissent d'eux-mêmes. */
  avancer(id: string, teinte: string, dt: number, souffle: boolean) {
    this.vent = Math.max(0, this.vent - dt / 3);
    if (souffle) {
      this.attente -= dt;
      if (this.attente <= 0) {
        if (id === 'dunes') { this.attente = .09 - this.vent * .05; this.semer('sable', { x: -.05, y: h(.5, 1), vx: h(.16, .38), vy: h(-.02, .012), r: h(.015, .05), vie: 8, a: h(.2, .6), rgb: SABLE }); }
        else if (id === 'brume') { this.attente = 1.3; this.semer('lueur', { x: h(-.1, .9), y: h(.5, .95), vx: h(.015, .04), r: h(.25, .5), vie: 9, a: h(.14, .26), rgb: BRUME }); }
        else if (id === 'perso') { this.attente = .4; this.poussiere(teinte); }
        else this.attente = 1;
      }
    }
    for (const g of this.grains) {
      g.age += dt;
      if (g.age < 0) continue;
      const v = g.f === 'sable' ? 1 + this.vent * 1.6 : 1;
      g.x += g.vx * dt * v; g.y += g.vy * dt;
    }
    this.grains = this.grains.filter((g) => g.age < g.vie && g.x < 1.4);
  }

  dessiner(c: C, w: number, hh: number, force: number) {
    const u = Math.min(w, hh), s = u / 4.5, q = s * .354;
    c.clearRect(0, 0, w, hh);
    c.globalCompositeOperation = 'lighter';
    for (const g of this.grains) {
      if (g.age < 0) continue;
      const p = g.age / g.vie, x = g.x * w, y = g.y * hh, r = g.r * u, a = g.a * force * Math.sin(Math.PI * Math.sqrt(p));
      if (a <= .003) continue;
      c.globalAlpha = Math.min(1, a);
      c.strokeStyle = c.fillStyle = `rgb(${g.rgb})`;
      if (g.f === 'lueur') c.drawImage(halo(g.rgb), x - r, y - r, r * 2, r * 2);
      else if (g.f === 'eclat') {
        c.drawImage(halo(g.rgb), x - r * .6, y - r * .6, r * 1.2, r * 1.2);
        const e = Math.max(.6, u * .0011);
        c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y - e); c.lineTo(x + r, y); c.lineTo(x, y + e); c.closePath();
        c.moveTo(x, y - r); c.lineTo(x + e, y); c.lineTo(x, y + r); c.lineTo(x - e, y); c.closePath(); c.fill();
      } else if (g.f === 'onde') {
        const plat = .14 + .16 * g.y;
        for (let k = 0; k < 3; k++) {
          const d = Math.sqrt(p) - k * .22;
          if (d <= 0) continue;
          c.globalAlpha = Math.min(1, a * (1 - k * .28)); c.lineWidth = Math.max(.8, u / 480) * (1.4 - p);
          c.beginPath(); c.ellipse(x, y, r * d, r * d * plat, 0, 0, TAU); c.stroke();
        }
      } else if (g.f === 'filante') {
        const n = Math.hypot(g.vx * w, g.vy * hh) || 1, L = r * Math.min(1, p * 3), x2 = x - g.vx * w / n * L, y2 = y - g.vy * hh / n * L;
        const d = c.createLinearGradient(x, y, x2, y2);
        d.addColorStop(0, `rgba(${g.rgb},1)`); d.addColorStop(1, `rgba(${g.rgb},0)`);
        c.strokeStyle = d; c.lineWidth = Math.max(1.2, u / 380); c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
        const t = u * .02; c.drawImage(halo(g.rgb), x - t, y - t, t * 2, t * 2);
      } else if (g.f === 'sable') {
        c.lineWidth = Math.max(.7, u / 700); c.beginPath(); c.moveTo(x, y); c.lineTo(x - r * (1 + this.vent), y); c.stroke();
      } else if (g.f === 'etoile') {
        const X = Math.round(x / s) * s, Y = Math.round(y / s) * s;
        c.lineWidth = Math.max(1, u / 420); etoile(c, X, Y, q);
        c.globalAlpha *= .45; c.drawImage(halo(g.rgb), X - s * .6, Y - s * .6, s * 1.2, s * 1.2);
      } else {
        // Une vague de lumière part du centre et allume chaque étoile à son passage.
        const front = p * (Math.hypot(w, hh) / 2 + s * 2);
        c.lineWidth = Math.max(1, u / 420);
        for (let j = 0; j <= hh / s + 1; j++) for (let i = 0; i <= w / s + 1; i++) {
          const e = 1 - Math.abs(Math.hypot(i * s - w / 2, j * s - hh / 2) - front) / (s * 1.1);
          if (e > 0) { c.globalAlpha = Math.min(1, e * g.a * force * (1 - p * .5)); etoile(c, i * s, j * s, q); }
        }
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
}
