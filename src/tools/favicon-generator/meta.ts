import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'favicon-generator',
  name: 'Favicon Generator',
  description: 'Create multi-size PNG favicons, favicon.ico, and HTML link tags from any image.',
  category: 'image',
  tags: ['favicon', 'ico', 'icon', 'pwa', 'apple-touch-icon', 'image', 'web'],
  icon: 'bi-app-indicator',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
