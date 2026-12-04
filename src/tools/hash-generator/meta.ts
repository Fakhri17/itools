import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'hash-generator',
  name: 'Hash Generator',
  description: 'Get SHA-256, SHA-512, and other hashes of text or files.',
  category: 'security',
  tags: ['hash', 'sha1', 'sha256', 'sha384', 'sha512', 'checksum', 'crypto'],
  icon: 'bi-hash',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
