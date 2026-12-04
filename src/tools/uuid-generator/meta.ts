import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'uuid-generator',
  name: 'UUID Generator',
  description: 'Generate one or many cryptographically random UUID v4s in your browser.',
  category: 'developer',
  tags: ['uuid', 'guid', 'id', 'random', 'generator'],
  icon: 'bi-fingerprint',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
