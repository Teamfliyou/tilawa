import type { IncomingMessage, ServerResponse } from 'node:http';
import { creerServeur } from '../serveur/src/app.js';

// Même serveur Fastify qu'en local, exposé comme fonction Vercel.
const app = creerServeur();

export default async function gerer(req: IncomingMessage, res: ServerResponse) {
  await app.ready();
  app.server.emit('request', req, res);
}
