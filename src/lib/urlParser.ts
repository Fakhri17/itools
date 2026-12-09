export interface QueryParamItem {
  id: string
  key: string
  value: string
  enabled: boolean
}

export interface ParsedUrlParts {
  isQueryOnly: boolean
  protocol: string
  host: string
  port: string
  pathname: string
  hash: string
  params: QueryParamItem[]
}

let paramIdCounter = 0

export function nextParamId(): string {
  paramIdCounter += 1
  return `param-${paramIdCounter}`
}

export function parseUrlInput(raw: string): ParsedUrlParts {
  const trimmed = raw.trim()
  if (!trimmed) {
    return {
      isQueryOnly: false,
      protocol: 'https:',
      host: '',
      port: '',
      pathname: '',
      hash: '',
      params: [],
    }
  }

  if (trimmed.startsWith('?') || (!trimmed.includes('://') && !trimmed.includes('/') && trimmed.includes('='))) {
    const search = trimmed.startsWith('?') ? trimmed.slice(1) : trimmed
    const sp = new URLSearchParams(search)
    const params: QueryParamItem[] = []
    sp.forEach((value, key) => {
      params.push({ id: nextParamId(), key, value, enabled: true })
    })
    return {
      isQueryOnly: true,
      protocol: '',
      host: '',
      port: '',
      pathname: '',
      hash: '',
      params,
    }
  }

  const hasScheme = /^[a-z][a-z\d+\-.]*:\/\//i.test(trimmed)
  let parsed: URL
  try {
    parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`)
  } catch {
    throw new Error('Could not parse this URL. Check the protocol, hostname, or syntax.')
  }

  const params: QueryParamItem[] = []
  parsed.searchParams.forEach((value, key) => {
    params.push({ id: nextParamId(), key, value, enabled: true })
  })

  return {
    isQueryOnly: false,
    protocol: parsed.protocol,
    host: parsed.hostname,
    port: parsed.port,
    pathname: parsed.pathname,
    hash: parsed.hash.replace(/^#/, ''),
    params,
  }
}

export function buildQueryString(params: readonly QueryParamItem[]): string {
  const sp = new URLSearchParams()
  for (const item of params) {
    if (!item.enabled) continue
    if (!item.key && !item.value) continue
    sp.append(item.key, item.value)
  }
  return sp.toString()
}

export function buildUrlFromParts(parts: ParsedUrlParts): string {
  const query = buildQueryString(parts.params)

  if (parts.isQueryOnly || !parts.host.trim()) {
    return query ? `?${query}` : ''
  }

  const protocol = parts.protocol.trim() || 'https:'
  const normalizedProtocol = protocol.endsWith(':') ? protocol : `${protocol}:`
  const host = parts.host.trim()
  const port = parts.port.trim() ? `:${parts.port.trim()}` : ''
  const rawPath = parts.pathname.trim()
  const pathname = rawPath ? (rawPath.startsWith('/') ? rawPath : `/${rawPath}`) : ''
  const search = query ? `?${query}` : ''
  const hash = parts.hash.trim() ? `#${parts.hash.trim().replace(/^#/, '')}` : ''

  return `${normalizedProtocol}//${host}${port}${pathname}${search}${hash}`
}
