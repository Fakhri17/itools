import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'terbilang',
  name: 'Terbilang (Indonesian Number to Words)',
  description: 'Spell out numbers in Indonesian words, ready for receipts and invoices.',
  category: 'converter',
  tags: ['terbilang', 'angka ke huruf', 'angka ke kata', 'rupiah', 'kuitansi', 'invoice', 'nominal'],
  icon: 'bi-123',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
