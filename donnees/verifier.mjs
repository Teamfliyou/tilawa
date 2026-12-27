// Vérifie que le texte du Coran est complet et inchangé.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const brut = readFileSync(new URL('./coran-arabe.json', import.meta.url));
const { sourates } = JSON.parse(brut);
const versets = sourates.reduce((n, s) => n + s.versets.length, 0);
const empreinte = createHash('sha256').update(brut).digest('hex');
const ATTENDU = 'edc6f93339a3f5fed29f73850c1fda01223c25ac000d16884f6743981e09e9b9';
console.log(`${sourates.length} sourates, ${versets} versets, ${empreinte}`);
if (sourates.length !== 114 || versets !== 6236 || empreinte !== ATTENDU) { console.error('Le texte a changé !'); process.exit(1); }
