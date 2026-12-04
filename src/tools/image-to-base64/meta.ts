import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'image-to-base64',
  name: 'Image to Base64',
  description: 'Turn an image into Base64 or a data URI for HTML and CSS.',
  category: 'converter',
  tags: ['base64', 'data uri', 'image', 'gambar', 'encode', 'css', 'html', 'inline', 'konversi'],
  icon: 'bi-file-earmark-code',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
