import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'cron-parser',
  name: 'Cron Expression Parser',
  description: 'Terjemahkan ekspresi cron ke bahasa Indonesia dan lihat jadwal eksekusi berikutnya.',
  category: 'developer',
  tags: ['cron', 'crontab', 'jadwal', 'schedule', 'scheduler', 'linux', 'job'],
  icon: 'bi-clock-history',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
