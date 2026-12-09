import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'http-status-codes',
  name: 'HTTP Status Codes',
  description: 'Search and filter standard HTTP status codes from 1xx to 5xx.',
  category: 'developer',
  tags: ['http', 'status', 'codes', 'rest', 'api', '404', '500', '200', 'reference'],
  icon: 'bi-signpost-split',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
