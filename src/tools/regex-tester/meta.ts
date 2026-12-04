import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'regex-tester',
  name: 'Regex Tester',
  description: 'Test regular expressions and see matches as you type.',
  category: 'developer',
  tags: ['regex', 'regexp', 'regular expression', 'pola', 'match', 'replace', 'javascript'],
  icon: 'bi-regex',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
