import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'slug-generator',
  name: 'Slug Generator',
  description: 'Ubah judul atau teks menjadi slug URL yang rapi dan ramah SEO, bisa sekaligus banyak baris.',
  category: 'text',
  tags: ['slug', 'url', 'seo', 'permalink', 'judul', 'kebab-case', 'blog'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
