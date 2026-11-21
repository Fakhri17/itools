import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'word-counter',
  name: 'Penghitung Kata & Karakter',
  description: 'Hitung jumlah kata, karakter, kalimat, paragraf, dan perkiraan waktu baca dari teks kamu.',
  category: 'text',
  tags: ['kata', 'karakter', 'word count', 'hitung', 'kalimat', 'seo', 'teks'],
  icon: 'bi-text-paragraph',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
