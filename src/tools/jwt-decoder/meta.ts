import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  description: 'Decode JWT headers and payloads, check expiry, and verify HMAC, RSA, or ECDSA signatures.',
  category: 'developer',
  tags: ['jwt', 'token', 'decode', 'verify', 'signature', 'auth', 'hmac', 'rsa'],
  icon: 'bi-key',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
