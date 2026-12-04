import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'sort-lines',
  name: 'Sort & Dedupe Lines',
  description: 'Sort lines, remove duplicates, or reverse the order.',
  category: 'text',
  tags: ['sort', 'urutkan', 'baris', 'duplikat', 'dedupe', 'unik', 'hapus baris kosong', 'reverse', 'list'],
  icon: 'bi-sort-alpha-down',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
