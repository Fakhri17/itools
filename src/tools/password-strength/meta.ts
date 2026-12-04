import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'password-strength',
  name: 'Password Strength Checker',
  description: 'See how strong your password is and how long it would take to crack.',
  category: 'security',
  tags: ['password', 'kata sandi', 'kekuatan', 'strength', 'entropi', 'security', 'cek password'],
  icon: 'bi-shield-check',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
