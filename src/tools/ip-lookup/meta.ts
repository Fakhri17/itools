import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'ip-lookup',
  name: 'IP Lookup',
  description: 'Cek alamat IP publik, negara, kota, ISP, dan zona waktu secara instan.',
  category: 'network',
  tags: ['ip', 'geolocation', 'isp', 'jaringan', 'timezone'],
  icon: 'bi-hdd-network',
  offline: false,
  externalApi: 'ipwho.is',
  status: 'stable',
} satisfies ToolMeta
