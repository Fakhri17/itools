import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'browser-info',
  name: 'Browser Info',
  description: 'Lihat user agent, resolusi layar, bahasa, zona waktu, dan fitur yang didukung browser kamu.',
  category: 'network',
  tags: ['browser', 'user agent', 'ua', 'layar', 'resolusi', 'viewport', 'timezone', 'zona waktu', 'perangkat', 'fitur'],
  icon: 'bi-window',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
