import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'regex-tester',
  name: 'Regex Tester',
  description: 'Test JavaScript regular expressions live, with match highlighting, capture groups, and text replacement.',
  category: 'developer',
  tags: ['regex', 'regexp', 'regular expression', 'pola', 'match', 'replace', 'javascript'],
  icon: 'bi-regex',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
