import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'case-converter',
  name: 'Case Converter',
  description: 'Switch text between camelCase, snake_case, kebab-case, and more.',
  category: 'text',
  tags: ['case', 'camelcase', 'snake_case', 'kebab-case', 'pascalcase', 'uppercase', 'lowercase', 'title case', 'huruf besar', 'huruf kecil'],
  icon: 'bi-type',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
