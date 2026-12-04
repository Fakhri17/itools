import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'timestamp-converter',
  name: 'Unix Timestamp Converter',
  description: 'Convert Unix timestamps to local and UTC dates and back, with automatic unit detection.',
  category: 'converter',
  tags: ['timestamp', 'unix', 'epoch', 'tanggal', 'waktu', 'utc', 'iso 8601', 'konversi'],
  icon: 'bi-clock-history',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
