import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'word-counter',
  name: 'Word & Character Counter',
  description: 'Count the words, characters, sentences, and paragraphs in your text, plus estimated reading time.',
  category: 'text',
  tags: ['kata', 'karakter', 'word count', 'hitung', 'kalimat', 'seo', 'teks'],
  icon: 'bi-text-paragraph',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
