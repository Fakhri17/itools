import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getCategoryById, getToolBySlug, tools } from '@/registry'
import { applyPageSeo, toAbsoluteUrl } from '@/lib/seo'
import { useToolsStore } from '@/stores/tools'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    toolSlug?: string
    noindex?: boolean
  }
}

const DEFAULT_TITLE = 'itools — Kumpulan Tools Internet Gratis'
const DEFAULT_DESCRIPTION =
  'Kumpulan tools internet gratis yang berjalan sepenuhnya di browser. Cepat, aman, dan tanpa perlu login.'

const toolRoutes: RouteRecordRaw[] = tools.map((tool) => ({
  path: `/${tool.slug}`,
  name: `tool-${tool.slug}`,
  component: tool.component,
  meta: {
    title: `${tool.name} — itools`,
    description: tool.description,
    toolSlug: tool.slug,
  },
}))

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
    meta: {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    },
  },
  {
    path: '/kategori/:category',
    name: 'category',
    component: () => import('@/pages/CategoryPage.vue'),
  },
  ...toolRoutes,
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: {
      title: 'Halaman Tidak Ditemukan — itools',
      description: 'Halaman atau tool yang kamu cari tidak ditemukan.',
      noindex: true,
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

function buildToolJsonLd(slug: string, path: string): Record<string, unknown> | null {
  const tool = getToolBySlug(slug)
  if (!tool) {
    return null
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    url: toAbsoluteUrl(path),
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    inLanguage: 'id',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
  }
}

router.afterEach((to) => {
  let title = to.meta.title ?? DEFAULT_TITLE
  let description = to.meta.description ?? DEFAULT_DESCRIPTION
  let noindex = to.meta.noindex === true

  if (to.name === 'category') {
    const categoryId = typeof to.params.category === 'string' ? to.params.category : ''
    const category = getCategoryById(categoryId)
    if (category) {
      title = `${category.name} — itools`
      description = category.description
    } else {
      title = 'Kategori Tidak Ditemukan — itools'
      description = 'Kategori tool yang kamu cari tidak ditemukan.'
      noindex = true
    }
  }

  applyPageSeo({
    title,
    description,
    path: to.path,
    noindex,
    jsonLd: typeof to.meta.toolSlug === 'string' ? buildToolJsonLd(to.meta.toolSlug, to.path) : null,
  })

  if (typeof to.meta.toolSlug === 'string') {
    const toolsStore = useToolsStore()
    toolsStore.recordRecent(to.meta.toolSlug)
  }
})

export default router
