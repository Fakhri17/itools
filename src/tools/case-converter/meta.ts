import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'case-converter',
  name: 'Case Converter',
  description: 'Convert text to camelCase, snake_case, kebab-case, Title Case, UPPERCASE, and other cases.',
  category: 'text',
  tags: ['case', 'camelcase', 'snake_case', 'kebab-case', 'pascalcase', 'uppercase', 'lowercase', 'title case', 'huruf besar', 'huruf kecil'],
  icon: 'bi-type',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
