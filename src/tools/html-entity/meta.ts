import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'html-entity',
  name: 'HTML Entity Encode / Decode',
  description: 'Turn special characters like < and & into HTML entities, or decode entities back to plain text.',
  category: 'converter',
  tags: ['html', 'entity', 'entities', 'escape', 'unescape', 'encode', 'decode', 'xss'],
  icon: 'bi-code',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
