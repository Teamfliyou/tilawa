import { QARIS } from './qaris.js';

/*
 * Seul fichier à changer pour passer à l'API officielle de Quran Foundation
 * (identifiants QF_CLIENT_ID et QF_CLIENT_SECRET, côté serveur uniquement).
 */
const AUDIO = 'https://api.qurancdn.com/api/qdc/audio/reciters';
const QURAN = 'https://api.quran.com/api/v4';
const QURANENC = 'https://quranenc.com/api/v1';
const CLE_FR = 'french_rashid';
const CLE_EN = 'english_rwwad';
const HOTE_AUDIO = 'download.quranicaudio.com';

/** [numéro du mot, début en ms, fin en ms] */
export type Segment = [number, number, number];
export interface VersetMinute { n: number; de: number; a: number; mots: Segment[] }
export interface Recitation { audio: string; versets: VersetMinute[] }
export interface Textes {
  phonetique: string[][];
  fr: string[]; notesFr: string[];
  en: string[]; notesEn: string[];
  versions: { fr: string; en: string };
}

async function lire<T>(url: string): Promise<T> {
  let derniere: unknown;
  for (let essai = 0; essai < 3; essai++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { accept: 'application/json' } });
      if (r.ok) return (await r.json()) as T;
      derniere = new Error(`${new URL(url).host} a répondu ${r.status}`);
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) { derniere = e; }
    await new Promise((ok) => setTimeout(ok, 400 * (essai + 1)));
  }
  throw derniere;
}

export async function recitation(cle: string, sourate: number): Promise<Recitation> {
  const qari = QARIS.find((q) => q.cle === cle)!;
  interface Brut { audio_files: { audio_url: string; verse_timings: { verse_key: string; timestamp_from: number; timestamp_to: number; segments?: number[][] }[] }[] }
  const j = await lire<Brut>(`${AUDIO}/${qari.id}/audio_files?chapter=${sourate}&segments=true`);
  const f = j.audio_files[0];
  if (!f?.verse_timings?.length) throw new Error('Récitation introuvable');
  const audio = new URL(f.audio_url);
  if (audio.protocol !== 'https:' || audio.host !== HOTE_AUDIO) throw new Error('Adresse audio inattendue');
  return {
    audio: audio.href,
    versets: f.verse_timings.map((v) => ({
      n: Number(v.verse_key.split(':')[1]),
      de: v.timestamp_from,
      a: v.timestamp_to,
      // Certaines entrées sont incomplètes ([1] sans temps) : on les ignore.
      mots: (v.segments ?? []).filter((s): s is Segment => s.length === 3 && s.every(Number.isFinite)),
    })),
  };
}

async function traduction(cle: string, sourate: number) {
  const j = await lire<{ result: { aya: string; translation: string; footnotes: string | null }[] }>(`${QURANENC}/translation/sura/${cle}/${sourate}`);
  const r = [...j.result].sort((a, b) => Number(a.aya) - Number(b.aya));
  return { texte: r.map((v) => v.translation.trim()), notes: r.map((v) => (v.footnotes ?? '').trim()) };
}

async function version(langue: 'fr' | 'en', cle: string) {
  const j = await lire<{ translations: { key: string; version: string }[] }>(`${QURANENC}/translations/list/${langue}`);
  return j.translations.find((t) => t.key === cle)?.version ?? '';
}

async function phonetique(sourate: number) {
  interface Page { verses: { verse_number: number; words: { char_type_name: string; transliteration: { text: string | null } | null }[] }[]; pagination: { total_pages: number } }
  const page = (p: number) => lire<Page>(`${QURAN}/verses/by_chapter/${sourate}?words=true&per_page=50&page=${p}`);
  const une = await page(1);
  const suite = await Promise.all(Array.from({ length: une.pagination.total_pages - 1 }, (_, i) => page(i + 2)));
  return [une, ...suite].flatMap((p) => p.verses).sort((a, b) => a.verse_number - b.verse_number)
    .map((v) => v.words.filter((m) => m.char_type_name === 'word').map((m) => m.transliteration?.text ?? '…'));
}

export async function textes(sourate: number): Promise<Textes> {
  const [ph, fr, en, vfr, ven] = await Promise.all([
    phonetique(sourate), traduction(CLE_FR, sourate), traduction(CLE_EN, sourate), version('fr', CLE_FR), version('en', CLE_EN),
  ]);
  return { phonetique: ph, fr: fr.texte, notesFr: fr.notes, en: en.texte, notesEn: en.notes, versions: { fr: vfr, en: ven } };
}
