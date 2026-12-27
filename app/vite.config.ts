import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { zipSync } from 'fflate';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { QARIS } from './src/qaris';

// Numéro croissant : l'application Android n'installe que ce qui est plus récent qu'elle.
const BUILD = Math.floor(Date.now() / 60_000);

/** La page /admin n'existe que sur le site : ni dans l'application Android, ni gardée hors ligne. */
const PAGE_ADMIN = /^(admin\.html|assets\/admin-.*)$/;

/** Emballe le site dans maj/ : c'est ce que le téléphone télécharge pour se mettre à jour. */
function paquetAndroid(): Plugin {
  return {
    name: 'paquet-android',
    apply: 'build',
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const dist = fileURLToPath(new URL('./dist', import.meta.url));
        const fichiers: Record<string, Uint8Array> = {};
        const parcourir = (d: string) => {
          for (const nom of readdirSync(d)) {
            const p = join(d, nom), rel = relative(dist, p).replaceAll('\\', '/');
            if (rel === 'maj' || PAGE_ADMIN.test(rel) || /^(sw|workbox-.*|registerSW)\.js$/.test(rel)) continue;
            if (statSync(p).isDirectory()) parcourir(p); else fichiers[rel] = readFileSync(p);
          }
        };
        parcourir(dist);
        const zip = zipSync(fichiers, { level: 9 });
        mkdirSync(join(dist, 'maj'), { recursive: true });
        writeFileSync(join(dist, 'maj', 'tilawa.zip'), zip);
        writeFileSync(join(dist, 'maj', 'version.json'), JSON.stringify({
          build: BUILD, version: `1.0.${BUILD}`, fichier: `tilawa.zip?b=${BUILD}`,
          sha256: createHash('sha256').update(zip).digest('hex'),
        }));
      },
    },
  };
}

/** Les listes dont les widgets Android ont besoin avant même le premier lancement de l'application. */
function listesWidgets(): Plugin {
  return {
    name: 'listes-widgets',
    apply: 'build',
    generateBundle() {
      const { sourates } = JSON.parse(readFileSync(new URL('../donnees/coran-arabe.json', import.meta.url), 'utf8')) as { sourates: { numero: number; arabe: string; translitteration: string; francais: string; versets: string[] }[] };
      this.emitFile({
        type: 'asset', fileName: 'widgets.json', source: JSON.stringify({
          sourates: sourates.map((s) => ({ n: s.numero, ar: s.arabe, nom: s.translitteration, fr: s.francais, v: s.versets.length })),
          qaris: QARIS.map(({ cle, nom, lettre, teinte }) => ({ cle, nom, lettre, teinte })),
        }),
      });
    },
  };
}

export default defineConfig({
  define: { __BUILD__: JSON.stringify(BUILD) },
  server: { fs: { allow: ['..'] }, proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: { rolldownOptions: { input: ['index.html', 'admin.html'] } },
  plugins: [
    react(),
    listesWidgets(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icone.svg', 'qaris/*.webp'],
      manifest: {
        name: 'Tilawa, écouter le Coran', short_name: 'Tilawa', lang: 'fr', display: 'standalone',
        background_color: '#0E1736', theme_color: '#0E1736', start_url: '/',
        icons: [
          { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,json,woff2,webp,svg,png}'],
        globIgnores: ['maj/**', 'widgets.json', 'admin.html', 'assets/admin-*'],
        maximumFileSizeToCacheInBytes: 3_000_000,
        navigateFallbackDenylist: [/^\/api\//, /^\/maj\//, /^\/admin/],
      },
    }),
    paquetAndroid(),
  ],
});
