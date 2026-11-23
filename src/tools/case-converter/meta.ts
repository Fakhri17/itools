import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'case-converter',
  name: 'Case Converter',
  description: 'Ubah teks ke camelCase, snake_case, kebab-case, Title Case, UPPERCASE, dan format penulisan lainnya.',
  category: 'text',
  tags: ['case', 'camelcase', 'snake_case', 'kebab-case', 'pascalcase', 'uppercase', 'lowercase', 'title case', 'huruf besar', 'huruf kecil'],
  icon: 'bi-type',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
