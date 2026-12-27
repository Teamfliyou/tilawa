import Fastify from 'fastify';
import { QARIS } from './qaris.js';
import { recitation, textes } from './sources.js';
import { adminPret, comptage, lireStats, motDePasseJuste, noter, type Ligne } from './stats.js';

// Conditions de Quran Foundation : une semaine de cache au maximum (1 jour + 6 jours).
const CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=518400';

export function creerServeur() {
  const app = Fastify({ logger: false });

  // Rien de personnel ici : l'application Android les lit depuis https://localhost.
  app.addHook('onRequest', async (_req, rep) => { rep.header('access-control-allow-origin', '*'); });

  app.setErrorHandler((erreur: Error & { validation?: unknown }, _req, rep) => {
    rep.header('cache-control', 'no-store');
    if (erreur.validation) return rep.code(400).send({ erreur: 'Demande invalide' });
    console.error(erreur.message);
    return rep.code(502).send({ erreur: 'La source ne répond pas, réessayez dans un instant.' });
  });

  const numero = { type: 'integer', minimum: 1, maximum: 114 };

  app.get('/api/sante', async () => ({ ok: true }));

  app.get('/api/qaris', async (_req, rep) => { rep.header('cache-control', CACHE); return QARIS; });

  app.get<{ Params: { cle: string; sourate: number } }>('/api/recitations/:cle/:sourate', {
    schema: { params: { type: 'object', properties: { cle: { enum: QARIS.map((q) => q.cle) }, sourate: numero } } },
  }, async (req, rep) => {
    const r = await recitation(req.params.cle, req.params.sourate);
    rep.header('cache-control', CACHE);
    return r;
  });

  app.get<{ Params: { sourate: number } }>('/api/textes/:sourate', {
    schema: { params: { type: 'object', properties: { sourate: numero } } },
  }, async (req, rep) => {
    const r = await textes(req.params.sourate);
    rep.header('cache-control', CACHE);
    return r;
  });

  // Envoyé en text/plain : le navigateur n'a pas à demander la permission avant (CORS).
  app.addContentTypeParser('text/plain', { parseAs: 'string', bodyLimit: 65_536 }, (_req, corps, fini) => {
    try { fini(null, JSON.parse(corps as string)); } catch { fini(Object.assign(new Error('JSON invalide'), { validation: [] }), undefined); }
  });

  app.post<{ Body: { plateforme: string; lignes: Ligne[] } }>('/api/ecoutes', {
    schema: { body: {
      type: 'object', required: ['plateforme', 'lignes'], properties: {
        plateforme: { enum: ['web', 'android'] },
        lignes: { type: 'array', minItems: 1, maxItems: 200, items: {
          type: 'object', required: ['jour', 'sourate', 'qari', 'ecoutes', 'secondes'], additionalProperties: false, properties: {
            jour: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' }, sourate: numero, qari: { enum: QARIS.map((q) => q.cle) },
            ecoutes: { type: 'integer', minimum: 0, maximum: 500 }, secondes: { type: 'integer', minimum: 0, maximum: 86_400 },
          },
        } },
      },
    } },
  }, async (req, rep) => {
    rep.header('cache-control', 'no-store');
    if (comptage()) await noter(req.body.plateforme, req.body.lignes);
    return rep.code(204).send();
  });

  app.get<{ Querystring: { jours: number } }>('/api/admin/stats', {
    schema: { querystring: { type: 'object', properties: { jours: { type: 'integer', enum: [0, 7, 30, 90], default: 30 } } } },
  }, async (req, rep) => {
    rep.header('cache-control', 'no-store');
    if (!adminPret()) return rep.code(503).send({ erreur: 'La page n’est pas encore configurée sur le serveur.' });
    if (!motDePasseJuste(req.headers.authorization)) {
      await new Promise((ok) => setTimeout(ok, 800));
      return rep.code(401).send({ erreur: 'Mot de passe incorrect.' });
    }
    return lireStats(req.query.jours);
  });

  return app;
}
