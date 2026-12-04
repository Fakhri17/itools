import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'word-counter',
  name: 'Word & Character Counter',
  description: 'Count words and characters, and see how long your text takes to read.',
  category: 'text',
  tags: ['kata', 'karakter', 'word count', 'hitung', 'kalimat', 'seo', 'teks'],
  icon: 'bi-text-paragraph',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
