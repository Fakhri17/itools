import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-to-base64',
  name: 'Image to Base64',
  description: 'Ubah gambar menjadi string Base64 atau Data URI siap pakai untuk HTML dan CSS.',
  category: 'converter',
  tags: ['base64', 'data uri', 'image', 'gambar', 'encode', 'css', 'html', 'inline', 'konversi'],
  icon: 'bi-file-earmark-code',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
