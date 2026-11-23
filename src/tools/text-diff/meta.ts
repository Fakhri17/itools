import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'text-diff',
  name: 'Text Diff',
  description: 'Bandingkan dua teks dan lihat baris atau kata yang ditambah, dihapus, maupun tetap sama.',
  category: 'text',
  tags: ['diff', 'compare', 'bandingkan', 'perbedaan', 'teks', 'text', 'kode', 'versi'],
  icon: 'bi-file-diff',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
