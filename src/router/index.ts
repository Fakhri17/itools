import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getCategoryById, getToolBySlug, tools } from '@/registry'
import {
  canAttemptChunkReload,
  clearChunkReloadAttempt,
  isChunkLoadError,
  recordChunkReloadAttempt,
} from '@/lib/chunkRecovery'
import { applyPageSeo, toAbsoluteUrl } from '@/lib/seo'
import { useAppErrorStore } from '@/stores/appError'
import { useToolsStore } from '@/stores/tools'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    toolSlug?: string
    noindex?: boolean
  }
}

const DEFAULT_TITLE = 'itools — Free Online Tools in Your Browser'
const DEFAULT_DESCRIPTION =
  'Free online tools that run entirely in your browser. Fast, private, and no sign-up required.'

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
    path: '/category/:category',
    name: 'category',
    component: () => import('@/pages/CategoryPage.vue'),
  },
  {
    path: '/kategori/:category',
    redirect: (to) => ({
      name: 'category',
      params: { category: to.params.category },
    }),
  },
  ...toolRoutes,
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: {
      title: 'Page Not Found — itools',
      description: "The page or tool you're looking for could not be found.",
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

function buildSiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'itools',
    description: DEFAULT_DESCRIPTION,
    url: toAbsoluteUrl('/'),
    inLanguage: 'en',
  }
}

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
    inLanguage: 'en',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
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
      title = 'Category Not Found — itools'
      description = "The tool category you're looking for could not be found."
      noindex = true
    }
  }

  const jsonLd =
    typeof to.meta.toolSlug === 'string'
      ? buildToolJsonLd(to.meta.toolSlug, to.path)
      : to.name === 'home'
        ? buildSiteJsonLd()
        : null

  applyPageSeo({
    title,
    description,
    path: to.path,
    noindex,
    jsonLd,
  })

  clearChunkReloadAttempt()
  useAppErrorStore().clear()

  if (typeof to.meta.toolSlug === 'string') {
    const toolsStore = useToolsStore()
    toolsStore.recordRecent(to.meta.toolSlug)
  }
})

router.onError((error, to) => {
  if (import.meta.env.DEV) {
    console.error('[itools router]', error)
  }

  const appErrorStore = useAppErrorStore()
  if (isChunkLoadError(error)) {
    const targetPath = to?.fullPath || window.location.pathname + window.location.search
    if (canAttemptChunkReload(targetPath)) {
      recordChunkReloadAttempt(targetPath)
      window.location.assign(targetPath)
      return
    }
    appErrorStore.setChunkError()
    return
  }

  appErrorStore.setRuntimeError()
})

export default router
