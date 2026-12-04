import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'html-entity',
  name: 'HTML Entity Encode / Decode',
  description: 'Escape special characters as HTML entities, or turn them back.',
  category: 'converter',
  tags: ['html', 'entity', 'entities', 'escape', 'unescape', 'encode', 'decode', 'xss'],
  icon: 'bi-code',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
