import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'cron-parser',
  name: 'Cron Expression Parser',
  description: 'Translate cron expressions into plain English and see the upcoming run times.',
  category: 'developer',
  tags: ['cron', 'crontab', 'jadwal', 'schedule', 'scheduler', 'linux', 'job'],
  icon: 'bi-clock-history',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
