/** Petite base IndexedDB : audio hors ligne, textes et minutages, fond personnel. */
let base: Promise<IDBDatabase> | undefined;
type Casier = 'audio' | 'api' | 'divers';

function ouvrir() {
  return (base ??= new Promise((ok, ko) => {
    const r = indexedDB.open('tilawa', 1);
    r.onupgradeneeded = () => { for (const c of ['audio', 'api', 'divers']) r.result.createObjectStore(c); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { base = undefined; ko(r.error); };
  }));
}
async function faire<T>(casier: Casier, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(casier, mode), r = f(t.objectStore(casier));
    t.oncomplete = () => ok(r.result as T);
    t.onerror = t.onabort = () => ko(t.error ?? r.error);
  });
}
export const coffre = {
  lire: <T>(c: Casier, k: string) => faire<T | undefined>(c, 'readonly', (s) => s.get(k)),
  ecrire: (c: Casier, k: string, v: unknown) => faire<unknown>(c, 'readwrite', (s) => s.put(v, k)),
  effacer: (c: Casier, k: string) => faire<unknown>(c, 'readwrite', (s) => s.delete(k)),
  cles: (c: Casier) => faire<IDBValidKey[]>(c, 'readonly', (s) => s.getAllKeys()).then((l) => l.map(String)),
};
