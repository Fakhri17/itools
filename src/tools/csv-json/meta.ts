import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'csv-json',
  name: 'CSV ↔ JSON',
  description: 'Turn CSV into JSON and back.',
  category: 'converter',
  tags: ['csv', 'json', 'excel', 'spreadsheet', 'tabel', 'konversi', 'data', 'tsv'],
  icon: 'bi-filetype-csv',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
