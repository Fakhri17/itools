import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'browser-info',
  name: 'Browser Info',
  description: "See your browser's user agent, screen size, language, and more.",
  category: 'network',
  tags: ['browser', 'user agent', 'ua', 'layar', 'resolusi', 'viewport', 'timezone', 'zona waktu', 'perangkat', 'fitur'],
  icon: 'bi-window',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
