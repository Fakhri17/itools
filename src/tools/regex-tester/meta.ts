import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'regex-tester',
  name: 'Regex Tester',
  description: 'Uji regular expression JavaScript secara langsung dengan highlight kecocokan, daftar grup, dan fitur ganti teks.',
  category: 'developer',
  tags: ['regex', 'regexp', 'regular expression', 'pola', 'match', 'replace', 'javascript'],
  icon: 'bi-regex',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
