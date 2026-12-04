import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'url-encoder',
  name: 'URL Encode / Decode',
  description: 'Encode, decode, and break down URLs.',
  category: 'converter',
  tags: ['url', 'encode', 'decode', 'percent encoding', 'query string', 'uri', 'parameter'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
