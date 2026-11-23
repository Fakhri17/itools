import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'data-size-converter',
  name: 'Data Size Converter',
  description: 'Konversi ukuran data antara bit, byte, KB, MB, GB, TB, serta satuan biner KiB, MiB, dan GiB.',
  category: 'converter',
  tags: ['byte', 'bit', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'gib', 'ukuran file', 'storage', 'konversi'],
  icon: 'bi-device-hdd',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
