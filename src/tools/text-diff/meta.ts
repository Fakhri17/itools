import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'text-diff',
  name: 'Text Diff',
  description: 'Compare two texts and see which lines or words were added, removed, or unchanged.',
  category: 'text',
  tags: ['diff', 'compare', 'bandingkan', 'perbedaan', 'teks', 'text', 'kode', 'versi'],
  icon: 'bi-file-diff',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
