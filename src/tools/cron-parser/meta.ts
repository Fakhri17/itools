import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'cron-parser',
  name: 'Cron Expression Parser',
  description: 'See what a cron expression means and when it runs next.',
  category: 'developer',
  tags: ['cron', 'crontab', 'jadwal', 'schedule', 'scheduler', 'linux', 'job'],
  icon: 'bi-clock-history',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
