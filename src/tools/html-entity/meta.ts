import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'html-entity',
  name: 'HTML Entity Encode / Decode',
  description: 'Ubah karakter khusus seperti < dan & menjadi HTML entity, atau kembalikan entity menjadi teks biasa.',
  category: 'converter',
  tags: ['html', 'entity', 'entities', 'escape', 'unescape', 'encode', 'decode', 'xss'],
  icon: 'bi-code',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
