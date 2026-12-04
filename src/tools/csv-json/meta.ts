import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'csv-json',
  name: 'CSV ↔ JSON',
  description: 'Convert CSV to JSON and back, with automatic delimiter detection and header support.',
  category: 'converter',
  tags: ['csv', 'json', 'excel', 'spreadsheet', 'tabel', 'konversi', 'data', 'tsv'],
  icon: 'bi-filetype-csv',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
