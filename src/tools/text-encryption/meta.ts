import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'text-encryption',
  name: 'Text Encryption',
  description: 'Encrypt and decrypt text with a password.',
  category: 'security',
  tags: ['encrypt', 'decrypt', 'enkripsi', 'dekripsi', 'aes', 'aes-gcm', 'pbkdf2', 'kata sandi', 'rahasia', 'kriptografi'],
  icon: 'bi-lock',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
