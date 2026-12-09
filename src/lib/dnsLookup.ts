export const DNS_RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SOA', 'CAA', 'PTR'] as const

export type DnsRecordType = (typeof DNS_RECORD_TYPES)[number]

export interface DnsAnswer {
  name: string
  type: number
  typeName: string
  ttl: number
  data: string
}

export interface DnsLookupResult {
  domain: string
  recordType: DnsRecordType
  status: number
  statusName: string
  answers: DnsAnswer[]
}

const DNS_TYPE_NUMBERS: Record<number, string> = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  6: 'SOA',
  12: 'PTR',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
  257: 'CAA',
}

const DNS_STATUS_NAMES: Record<number, string> = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN',
  4: 'NOTIMP',
  5: 'REFUSED',
}

const DOMAIN_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i

const MAX_CACHE_ENTRIES = 60
const resultCache = new Map<string, DnsLookupResult>()

export function normalizeDomain(input: string): string {
  let text = input.trim().toLowerCase()
  if (!text) return ''

  if (/^https?:\/\//i.test(text)) {
    try {
      text = new URL(text).hostname.toLowerCase()
    } catch {
      return ''
    }
  } else {
    text = text.split(/[/?#]/)[0] ?? ''
    text = text.replace(/:\d+$/, '')
  }

  return text.replace(/\.+$/, '')
}

export function isValidDomain(domain: string): boolean {
  if (!domain || domain.length > 253) return false
  return DOMAIN_PATTERN.test(domain)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function rememberResult(key: string, value: DnsLookupResult): void {
  resultCache.delete(key)
  resultCache.set(key, value)
  if (resultCache.size > MAX_CACHE_ENTRIES) {
    const oldest = resultCache.keys().next().value
    if (oldest !== undefined) resultCache.delete(oldest)
  }
}

export async function fetchDnsRecords(
  domainInput: string,
  recordType: DnsRecordType,
  signal?: AbortSignal,
): Promise<DnsLookupResult> {
  const domain = normalizeDomain(domainInput)
  if (!isValidDomain(domain)) {
    throw new Error('Enter a valid domain name (e.g. example.com or sub.example.org).')
  }

  const cacheKey = `${domain}:${recordType}`
  const cached = resultCache.get(cacheKey)
  if (cached) return cached

  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(recordType)}`

  let response: Response
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      signal,
    })
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error('Could not reach the DNS resolver. Check your internet connection.')
  }

  if (response.status === 429) {
    throw new Error('Rate limit reached. Please wait a moment and try again.')
  }

  if (!response.ok) {
    throw new Error(`DNS request failed with HTTP status ${response.status}.`)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error('The DNS resolver returned an invalid response.')
  }

  if (!isRecord(data) || typeof data.Status !== 'number') {
    throw new Error('The DNS resolver returned an unexpected response.')
  }

  const rawAnswers = Array.isArray(data.Answer) ? data.Answer : []
  const answers: DnsAnswer[] = []

  for (const item of rawAnswers) {
    if (!isRecord(item)) continue
    const name = typeof item.name === 'string' ? item.name.replace(/\.$/, '') : domain
    const type = typeof item.type === 'number' ? item.type : 0
    const ttl = typeof item.TTL === 'number' ? item.TTL : 0
    const value = typeof item.data === 'string' ? item.data : ''
    if (!value) continue

    answers.push({
      name,
      type,
      typeName: DNS_TYPE_NUMBERS[type] ?? String(type),
      ttl,
      data: value,
    })
  }

  const result: DnsLookupResult = {
    domain,
    recordType,
    status: data.Status,
    statusName: DNS_STATUS_NAMES[data.Status] ?? `STATUS ${data.Status}`,
    answers,
  }

  rememberResult(cacheKey, result)
  return result
}
