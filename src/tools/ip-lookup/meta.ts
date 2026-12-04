import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'ip-lookup',
  name: 'IP Lookup',
  description: 'Find the country, city, and ISP behind any IP address.',
  category: 'network',
  tags: ['ip', 'geolocation', 'isp', 'jaringan', 'timezone'],
  icon: 'bi-hdd-network',
  offline: false,
  externalApi: 'ipwho.is',
  status: 'stable',
} satisfies ToolMeta
