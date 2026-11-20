import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'password-generator',
  name: 'Password Generator',
  description: 'Buat kata sandi acak yang kuat menggunakan Web Crypto lengkap dengan indikator kekuatan.',
  category: 'security',
  tags: ['password', 'kata sandi', 'security', 'generator', 'random'],
  icon: 'bi-key',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
