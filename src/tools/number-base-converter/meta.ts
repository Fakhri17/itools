import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  description: 'Konversi bilangan bulat antara biner, oktal, desimal, heksadesimal, dan basis 2–36 tanpa batas ukuran.',
  category: 'converter',
  tags: ['binary', 'biner', 'hex', 'heksadesimal', 'octal', 'oktal', 'decimal', 'desimal', 'basis', 'radix', 'bigint'],
  icon: 'bi-123',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
