import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'text-encryption',
  name: 'Text Encryption',
  description: 'Enkripsi dan dekripsi teks dengan kata sandi memakai AES-256-GCM, sepenuhnya di browser.',
  category: 'security',
  tags: ['encrypt', 'decrypt', 'enkripsi', 'dekripsi', 'aes', 'aes-gcm', 'pbkdf2', 'kata sandi', 'rahasia', 'kriptografi'],
  icon: 'bi-lock',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
