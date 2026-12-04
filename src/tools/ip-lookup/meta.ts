import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'ip-lookup',
  name: 'IP Lookup',
  description: 'Look up a public IP address with its country, city, ISP, and time zone instantly.',
  category: 'network',
  tags: ['ip', 'geolocation', 'isp', 'jaringan', 'timezone'],
  icon: 'bi-hdd-network',
  offline: false,
  externalApi: 'ipwho.is',
  status: 'stable',
} satisfies ToolMeta
