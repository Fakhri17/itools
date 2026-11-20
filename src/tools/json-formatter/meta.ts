import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'json-formatter',
  name: 'JSON Formatter',
  description: 'Format, minify, dan validasi JSON lengkap dengan posisi error secara instan.',
  category: 'developer',
  tags: ['json', 'formatter', 'minify', 'validator', 'beautify'],
  icon: 'bi-braces',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
