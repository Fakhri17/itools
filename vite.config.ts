import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import {
  renderAppIconPng,
  renderDesktopScreenshotPng,
  renderMobileScreenshotPng,
  renderOgImagePng,
} from './build/brandPng.ts'
import { categories } from './src/registry/categories.ts'

function getToolSlugs(): string[] {
  const toolsDir = fileURLToPath(new URL('./src/tools', import.meta.url))
  return readdirSync(toolsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(`${toolsDir}/${entry.name}/meta.ts`))
    .map((entry) => entry.name)
    .sort()
}

function buildServiceWorkerSource(cacheName: string, precacheUrls: string[]): string {
  const serializedUrls = JSON.stringify(precacheUrls)
  return `const CACHE_PREFIX = 'itools-';
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${serializedUrls};
const CACHEABLE_CDN_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheIfOk(request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            void caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', response.clone()));
          }
          return response;
        })
        .catch(async () => (await caches.match('/index.html')) || Response.error()),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname === '/sw.js') return;
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => cacheIfOk(request, response));
      }),
    );
    return;
  }

  if (CACHEABLE_CDN_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((response) => cacheIfOk(request, response))
          .catch(() => cached);
        return cached || networkPromise;
      }),
    );
  }
});
`
}

function pwaAndBrandAssets(): Plugin {
  let cachedAssets: Map<string, Uint8Array> | null = null

  function getGeneratedImages(): Map<string, Uint8Array> {
    if (!cachedAssets) {
      cachedAssets = new Map<string, Uint8Array>([
        ['icon-192.png', renderAppIconPng(192)],
        ['icon-512.png', renderAppIconPng(512)],
        ['apple-touch-icon.png', renderAppIconPng(180)],
        ['og-image.png', renderOgImagePng()],
        ['screenshot-wide.png', renderDesktopScreenshotPng()],
        ['screenshot-narrow.png', renderMobileScreenshotPng()],
      ])
    }
    return cachedAssets
  }

  return {
    name: 'itools-pwa-and-brand-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0]?.replace(/^\/+/, '') ?? ''
        const asset = getGeneratedImages().get(pathname)
        if (!asset) {
          next()
          return
        }
        res.statusCode = 200
        res.setHeader('Content-Type', 'image/png')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(asset)
      })
    },
    generateBundle(_options, bundle) {
      for (const [fileName, source] of getGeneratedImages()) {
        this.emitFile({ type: 'asset', fileName, source })
      }

      const entryUrls = new Set<string>([
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/icon.svg',
        '/icon-192.png',
        '/icon-512.png',
      ])

      const bundleNames = Object.keys(bundle).sort()
      for (const name of bundleNames) {
        const item = bundle[name]
        if (!item) continue
        if (item.type === 'chunk' && item.isEntry) {
          entryUrls.add(`/${item.fileName}`)
        } else if (item.type === 'asset' && name.startsWith('assets/index-') && name.endsWith('.css')) {
          entryUrls.add(`/${item.fileName}`)
        }
      }

      const versionHash = createHash('sha256')
        .update(bundleNames.join('\n'))
        .digest('hex')
        .slice(0, 10)

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: buildServiceWorkerSource(`itools-${versionHash}`, Array.from(entryUrls)),
      })
    },
  }
}

function seoFiles(siteUrl: string): Plugin {
  return {
    name: 'itools-seo-files',
    apply: 'build',
    generateBundle() {
      const robotsLines = ['User-agent: *', 'Allow: /']

      if (siteUrl) {
        const paths = [
          '/',
          ...categories.map((category) => `/category/${category.id}`),
          ...getToolSlugs().map((slug) => `/${slug}`),
        ]
        const urls = paths.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n')
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        })
        robotsLines.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
      } else {
        this.warn('VITE_SITE_URL / URL is not set; skipping sitemap.xml generation.')
      }

      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robotsLines.join('\n')}\n` })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_SITE_URL || env.URL || '').replace(/\/+$/, '')

  return {
    plugins: [vue(), tailwindcss(), vueDevTools(), pwaAndBrandAssets(), seoFiles(siteUrl)],
    define: {
      'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
