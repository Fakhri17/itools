import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { categories } from './src/registry/categories'

function getToolSlugs(): string[] {
  const toolsDir = fileURLToPath(new URL('./src/tools', import.meta.url))
  return readdirSync(toolsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(`${toolsDir}/${entry.name}/meta.ts`))
    .map((entry) => entry.name)
    .sort()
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
          ...categories.map((category) => `/kategori/${category.id}`),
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
        this.warn('VITE_SITE_URL / URL belum diset, sitemap.xml tidak dibuat.')
      }

      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robotsLines.join('\n')}\n` })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_SITE_URL || env.URL || '').replace(/\/+$/, '')

  return {
    plugins: [vue(), tailwindcss(), vueDevTools(), seoFiles(siteUrl)],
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
