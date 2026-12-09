import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'markdown-previewer',
  name: 'Markdown Previewer',
  description: 'Write Markdown with a live rendered preview and export clean HTML.',
  category: 'developer',
  tags: ['markdown', 'md', 'preview', 'html', 'editor', 'readme'],
  icon: 'bi-markdown',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
