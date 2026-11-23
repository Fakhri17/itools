import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-resizer',
  name: 'Image Resizer',
  description: 'Ubah ukuran gambar ke piksel atau persentase tertentu dengan rasio yang bisa dikunci, langsung di browser.',
  category: 'image',
  tags: ['image', 'gambar', 'resize', 'ubah ukuran', 'dimensi', 'skala', 'foto', 'jpeg', 'png', 'webp'],
  icon: 'bi-aspect-ratio',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
