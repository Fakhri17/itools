import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'base64',
  name: 'Base64 Encode / Decode',
  description: 'Encode dan decode teks Base64 dengan dukungan penuh karakter UTF-8.',
  category: 'converter',
  tags: ['base64', 'encode', 'decode', 'utf8', 'konversi'],
  icon: 'bi-file-earmark-binary',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
