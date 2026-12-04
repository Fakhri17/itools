import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'data-size-converter',
  name: 'Data Size Converter',
  description: 'Convert data sizes between bits, bytes, KB, MB, GB, TB, and binary units like KiB, MiB, and GiB.',
  category: 'converter',
  tags: ['byte', 'bit', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'gib', 'ukuran file', 'storage', 'konversi'],
  icon: 'bi-device-hdd',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
