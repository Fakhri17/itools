import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  description: 'Decode a JWT, check when it expires, and verify its signature.',
  category: 'developer',
  tags: ['jwt', 'token', 'decode', 'verify', 'signature', 'auth', 'hmac', 'rsa'],
  icon: 'bi-key',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
