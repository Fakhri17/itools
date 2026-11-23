import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'csv-json',
  name: 'CSV ↔ JSON',
  description: 'Konversi data CSV ke JSON dan sebaliknya, dengan deteksi pemisah otomatis dan dukungan header.',
  category: 'converter',
  tags: ['csv', 'json', 'excel', 'spreadsheet', 'tabel', 'konversi', 'data', 'tsv'],
  icon: 'bi-filetype-csv',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
