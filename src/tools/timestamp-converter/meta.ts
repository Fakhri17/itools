import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'timestamp-converter',
  name: 'Unix Timestamp Converter',
  description: 'Convert Unix timestamps to readable dates and back.',
  category: 'converter',
  tags: ['timestamp', 'unix', 'epoch', 'tanggal', 'waktu', 'utc', 'iso 8601', 'konversi'],
  icon: 'bi-clock-history',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
