import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-resizer',
  name: 'Image Resizer',
  description: 'Resize images to exact pixels or a percentage, with an optional locked aspect ratio, right in your browser.',
  category: 'image',
  tags: ['image', 'gambar', 'resize', 'ubah ukuran', 'dimensi', 'skala', 'foto', 'jpeg', 'png', 'webp'],
  icon: 'bi-aspect-ratio',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
