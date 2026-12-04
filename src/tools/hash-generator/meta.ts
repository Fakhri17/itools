import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'hash-generator',
  name: 'Hash Generator',
  description: 'Compute SHA-1, SHA-256, SHA-384, and SHA-512 hashes of text or files locally.',
  category: 'security',
  tags: ['hash', 'sha1', 'sha256', 'sha384', 'sha512', 'checksum', 'crypto'],
  icon: 'bi-hash',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
