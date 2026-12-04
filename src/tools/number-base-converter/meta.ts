import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  description: 'Convert numbers between binary, decimal, hex, and other bases.',
  category: 'converter',
  tags: ['binary', 'biner', 'hex', 'heksadesimal', 'octal', 'oktal', 'decimal', 'desimal', 'basis', 'radix', 'bigint'],
  icon: 'bi-123',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
