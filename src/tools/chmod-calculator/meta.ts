import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'chmod-calculator',
  name: 'Chmod Calculator',
  description: 'Calculate Unix file permissions in octal and symbolic notation.',
  category: 'developer',
  tags: ['chmod', 'unix', 'linux', 'permissions', 'octal', 'rwx', 'bash'],
  icon: 'bi-terminal',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
