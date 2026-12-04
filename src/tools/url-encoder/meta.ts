import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'url-encoder',
  name: 'URL Encode / Decode',
  description: 'Encode and decode URLs or query strings, and break a URL down into its parts and parameters.',
  category: 'converter',
  tags: ['url', 'encode', 'decode', 'percent encoding', 'query string', 'uri', 'parameter'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
