import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'password-generator',
  name: 'Password Generator',
  description: 'Generate strong random passwords with Web Crypto, plus a strength meter.',
  category: 'security',
  tags: ['password', 'kata sandi', 'security', 'generator', 'random'],
  icon: 'bi-key',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
