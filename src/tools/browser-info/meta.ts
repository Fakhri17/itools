import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'browser-info',
  name: 'Browser Info',
  description: 'See your user agent, screen resolution, language, time zone, and the features your browser supports.',
  category: 'network',
  tags: ['browser', 'user agent', 'ua', 'layar', 'resolusi', 'viewport', 'timezone', 'zona waktu', 'perangkat', 'fitur'],
  icon: 'bi-window',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
