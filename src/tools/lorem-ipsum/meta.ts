import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'lorem-ipsum',
  name: 'Lorem Ipsum Generator',
  description: 'Buat teks dummy Lorem Ipsum dalam jumlah paragraf, kalimat, atau kata tertentu.',
  category: 'text',
  tags: ['lorem ipsum', 'dummy', 'placeholder', 'teks contoh', 'generator', 'desain', 'mockup'],
  icon: 'bi-paragraph',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
