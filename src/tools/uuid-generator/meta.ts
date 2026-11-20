import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'uuid-generator',
  name: 'UUID Generator',
  description: 'Generate satu atau banyak UUID v4 acak secara kriptografis di browser.',
  category: 'developer',
  tags: ['uuid', 'guid', 'id', 'random', 'generator'],
  icon: 'bi-fingerprint',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
