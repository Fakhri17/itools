import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  description: 'Convert integers between binary, octal, decimal, hexadecimal, and any base from 2 to 36, with no size limit.',
  category: 'converter',
  tags: ['binary', 'biner', 'hex', 'heksadesimal', 'octal', 'oktal', 'decimal', 'desimal', 'basis', 'radix', 'bigint'],
  icon: 'bi-123',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
