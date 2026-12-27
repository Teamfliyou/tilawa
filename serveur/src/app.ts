import Fastify from 'fastify';
import { QARIS } from './qaris.js';
import { recitation, textes } from './sources.js';

// Conditions de Quran Foundation : une semaine de cache au maximum (1 jour + 6 jours).
const CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=518400';

export function creerServeur() {
  const app = Fastify({ logger: false });

  // Données publiques en lecture seule : l'application Android les lit depuis https://localhost.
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

  return app;
}
