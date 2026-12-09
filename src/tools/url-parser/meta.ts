import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'url-parser',
  name: 'URL Parser & Query Builder',
  description: 'Break down any URL and edit query string parameters interactively.',
  category: 'developer',
  tags: ['url', 'query', 'querystring', 'params', 'parser', 'builder', 'utm'],
  icon: 'bi-link-45deg',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
