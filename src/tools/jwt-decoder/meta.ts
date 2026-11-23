import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'jwt-decoder',
  name: 'JWT Decoder',
  description: 'Decode header dan payload JWT, cek masa berlaku, dan verifikasi signature HMAC, RSA, atau ECDSA.',
  category: 'developer',
  tags: ['jwt', 'token', 'decode', 'verify', 'signature', 'auth', 'hmac', 'rsa'],
  icon: 'bi-key',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
