/* Décors animés, repris tels quels de la maquette (design/ecrans/Main.dc.html). */
type C = CanvasRenderingContext2D;
export const DECORS: [string, string][] = [['nuit', 'Nuit étoilée'], ['ocean', 'Océan'], ['dunes', 'Dunes'], ['brume', 'Montagnes'], ['pluie', 'Pluie'], ['zellige', 'Géométrie']];
const TAU = Math.PI * 2;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
function ridge(c: C, w: number, h: number, base: number, amp: number, seed: number, col: string) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
  for (let i = 0; i <= 80; i++) { const x = i / 80; c.lineTo(x * w, h * (base - amp * (Math.sin(x * 5 + seed) * .5 + Math.sin(x * 11 + seed * 2.300) * .3 + Math.sin(x * 23 + seed * 4.100) * .12))); }
  c.lineTo(w, h); c.closePath(); c.fill();
}
function sky(c: C, w: number, h: number, stops: [number, string][]) { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach((s) => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(0, 0, w, h); }
export function dessiner(c: C, id: string, w: number, h: number, t: number) {
  const u = Math.min(w, h);
  c.globalAlpha = 1;
  if (id === 'nuit') {
    sky(c, w, h, [[0, '#070B22'], [.55, '#1A2860'], [1, '#4A5A9E']]);
    const n = Math.round(60 + w / 7);
    for (let i = 0; i < n; i++) { c.globalAlpha = .35 + .6 * Math.abs(Math.sin(t * (.3 + rnd(i) * .6) + i)); c.fillStyle = '#EEF1FB'; c.beginPath(); c.arc(rnd(i + 9) * w, rnd(i + 400) * h * .8, u * (.0008 + rnd(i + 70) * .0017) + .25, 0, TAU); c.fill(); }
    c.globalAlpha = 1; c.save(); c.translate(w * .8, h * .24); c.rotate(-.45); const r = u * .055;
    c.fillStyle = '#F3F0E2'; c.shadowColor = 'rgba(243,240,226,.7)'; c.shadowBlur = r; c.beginPath(); c.arc(0, 0, r, .941, TAU - .941); c.arc(r * .45, 0, r * .82, 4.883, 1.400, true); c.closePath(); c.fill(); c.restore();
    ridge(c, w, h, .86, .05, 1.200, '#1B2858'); ridge(c, w, h, .93, .05, 4, '#0B1230');
  } else if (id === 'dunes') {
    sky(c, w, h, [[0, '#2A2352'], [.4, '#9A4B6B'], [.68, '#EFA36C']]);
    c.fillStyle = '#FFE0AE'; c.beginPath(); c.arc(w * .68, h * .5, u * .07, 0, TAU); c.fill();
    ([['#B8684F', .62, .06], ['#8C4447', .72, .07], ['#5B2D40', .83, .08], ['#331C33', .95, .07]] as [string, number, number][]).forEach((d, i) => ridge(c, w, h, d[1], d[2], i * 2.1 + t * .012 * (i + 1), d[0]));
  } else if (id === 'ocean') {
    sky(c, w, h, [[0, '#081A33'], [.5, '#2B6286'], [.51, '#0F3A56'], [1, '#05121F']]);
    c.fillStyle = '#F4F1DF'; c.beginPath(); c.arc(w * .5, h * .19, u * .055, 0, TAU); c.fill();
    for (let i = 0; i < 130; i++) { const k = rnd(i), y = h * (.52 + .48 * k * k), s = (y / h - .5) * 2; const near = i % 2; const x = near ? w * .5 + (rnd(i + 50) - .5) * u * (.12 + s * .7) : rnd(i + 50) * w; c.globalAlpha = (near ? .6 : .22) * (.4 + .6 * Math.abs(Math.sin(t * .8 + i))); c.fillStyle = near ? '#F4F1DF' : '#8FC1D9'; const l = u * (.02 + s * .13); c.fillRect(x - l / 2 + Math.sin(t * .5 + i) * 6 * s, y, l, 1 + s * 2.500); }
  } else if (id === 'brume') {
    sky(c, w, h, [[0, '#3B5B6B'], [.6, '#A9BFC0'], [1, '#D3DAD2']]);
    ['#8AA5AA', '#648791', '#416673', '#234552', '#102B36'].forEach((k, i) => { ridge(c, w, h, .48 + i * .13, .11, i * 1.700 + 2, k); const g = c.createLinearGradient(0, h * (.5 + i * .12), 0, h * (.68 + i * .12)); g.addColorStop(0, 'rgba(211,218,210,0)'); g.addColorStop(1, 'rgba(211,218,210,' + (.2 + .12 * Math.sin(t * .25 + i * 2)) + ')'); c.fillStyle = g; c.fillRect(0, h * (.5 + i * .12), w, h * .18); });
  } else if (id === 'pluie') {
    sky(c, w, h, [[0, '#16202E'], [1, '#2C3A48']]);
    for (let i = 0; i < 26; i++) { c.globalAlpha = .1 + .13 * rnd(i + 3); c.fillStyle = ['#E9A45F', '#7FA8C9', '#C9735B', '#E8D9A8'][i % 4]!; c.beginPath(); c.arc(rnd(i) * w, h * (.3 + rnd(i + 30) * .6), u * (.03 + rnd(i + 60) * .08), 0, TAU); c.fill(); }
    c.strokeStyle = '#D5E3EE'; c.lineWidth = Math.max(.6, u / 700);
    for (let i = 0; i < 150; i++) { const y = ((rnd(i + 200) + t * (.5 + rnd(i) * .6)) % 1.200 - .1) * h, x = rnd(i + 90) * w; c.globalAlpha = .12 + .3 * rnd(i + 5); c.beginPath(); c.moveTo(x, y); c.lineTo(x - u * .008, y + u * (.04 + .05 * rnd(i))); c.stroke(); }
  } else {
    sky(c, w, h, [[0, '#101B45'], [1, '#0B1230']]);
    const s = u / 4.500, q = s * .354; c.lineWidth = Math.max(.7, u / 600);
    for (let y = 0; y <= h / s + 1; y++) for (let x = 0; x <= w / s + 1; x++) { const a = .16 + .42 * Math.pow(Math.max(0, Math.sin(t * .35 + x * .55 + y * .8)), 3); c.globalAlpha = a; c.strokeStyle = '#B9C8FF'; c.save(); c.translate(x * s, y * s); for (let k = 0; k < 4; k++) { c.strokeRect(-q, -q, q * 2, q * 2); c.rotate(Math.PI / 8); } c.restore(); c.save(); c.translate((x + .5) * s, (y + .5) * s); c.strokeRect(-q * .42, -q * .42, q * .84, q * .84); c.rotate(Math.PI / 4); c.strokeRect(-q * .42, -q * .42, q * .84, q * .84); c.restore(); }
  }
  c.globalAlpha = 1;
}

