import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'slug-generator',
  name: 'Slug Generator',
  description: 'Turn titles or text into clean, SEO-friendly URL slugs, one line or many at once.',
  category: 'text',
  tags: ['slug', 'url', 'seo', 'permalink', 'judul', 'kebab-case', 'blog'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
