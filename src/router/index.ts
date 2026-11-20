import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getCategoryById, tools } from '@/registry'
import { useToolsStore } from '@/stores/tools'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    toolSlug?: string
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

function updateMetaDescription(content: string): void {
  let tag = document.querySelector('meta[name="description"]')
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', 'description')
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

router.afterEach((to) => {
  let title = to.meta.title ?? DEFAULT_TITLE
  let description = to.meta.description ?? DEFAULT_DESCRIPTION

  if (to.name === 'category') {
    const categoryId = typeof to.params.category === 'string' ? to.params.category : ''
    const category = getCategoryById(categoryId)
    if (category) {
      title = `${category.name} — itools`
      description = category.description
    } else {
      title = 'Kategori Tidak Ditemukan — itools'
      description = 'Kategori tool yang kamu cari tidak ditemukan.'
    }
  }

  document.title = title
  updateMetaDescription(description)

  if (typeof to.meta.toolSlug === 'string') {
    const toolsStore = useToolsStore()
    toolsStore.recordRecent(to.meta.toolSlug)
  }
})

export default router
