import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-compressor',
  name: 'Image Compressor',
  description: 'Kompres, ubah ukuran, dan konversi gambar ke JPEG, WebP, atau PNG langsung di browser.',
  category: 'image',
  tags: ['image', 'gambar', 'compress', 'kompres', 'resize', 'jpeg', 'webp', 'png', 'foto'],
  icon: 'bi-file-earmark-image',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
