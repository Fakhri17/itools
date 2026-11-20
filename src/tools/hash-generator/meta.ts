import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'hash-generator',
  name: 'Hash Generator',
  description: 'Hitung hash SHA-1, SHA-256, SHA-384, dan SHA-512 untuk teks atau file secara lokal.',
  category: 'security',
  tags: ['hash', 'sha1', 'sha256', 'sha384', 'sha512', 'checksum', 'crypto'],
  icon: 'bi-hash',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
