import type { ToolMeta } from '@/types/tool'

export default {
  slug: 'dns-lookup',
  name: 'DNS Lookup',
  description: 'Query A, AAAA, MX, TXT, CNAME, NS, SOA, and CAA records for any domain.',
  category: 'network',
  tags: ['dns', 'domain', 'mx', 'txt', 'cname', 'nameserver', 'network', 'doh'],
  icon: 'bi-globe',
  offline: false,
  externalApi: 'cloudflare-dns.com',
  status: 'stable',
} satisfies ToolMeta
