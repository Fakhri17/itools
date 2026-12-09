import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'subnet-calculator',
  name: 'Subnet / CIDR Calculator',
  description: 'Calculate IPv4 network ranges, subnet masks, wildcard masks, and usable hosts.',
  category: 'network',
  tags: ['subnet', 'cidr', 'ipv4', 'netmask', 'network', 'jaringan', 'ip'],
  icon: 'bi-diagram-3',
  offline: true,
  externalApi: null,
  status: 'stable',
} satisfies ToolMeta
