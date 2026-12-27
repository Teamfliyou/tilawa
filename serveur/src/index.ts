import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import statique from '@fastify/static';
import { creerServeur } from './app.js';

const app = creerServeur();
const site = fileURLToPath(new URL('../../app/dist', import.meta.url));
if (existsSync(site)) {
  await app.register(statique, { root: site });
  app.get('/admin', (_req, rep) => rep.sendFile('admin.html'));
}

const port = Number(process.env.PORT ?? 8787);
await app.listen({ port, host: process.env.HOST ?? '127.0.0.1' });
console.log(`Tilawa : http://localhost:${port}`);
