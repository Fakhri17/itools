import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'json-to-typescript',
  name: 'JSON to TypeScript',
  description: 'Generate TypeScript interfaces or type aliases from any JSON payload.',
  category: 'developer',
  tags: ['json', 'typescript', 'ts', 'interface', 'type', 'codegen', 'schema'],
  icon: 'bi-filetype-tsx',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
