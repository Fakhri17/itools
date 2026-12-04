import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'slug-generator',
  name: 'Slug Generator',
  description: 'Turn any title into a clean URL slug.',
  category: 'text',
  tags: ['slug', 'url', 'seo', 'permalink', 'judul', 'kebab-case', 'blog'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
