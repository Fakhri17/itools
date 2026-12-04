import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-compressor',
  name: 'Image Compressor',
  description: 'Compress, resize, and convert images to JPEG, WebP, or PNG right in your browser.',
  category: 'image',
  tags: ['image', 'gambar', 'compress', 'kompres', 'resize', 'jpeg', 'webp', 'png', 'foto'],
  icon: 'bi-file-earmark-image',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
