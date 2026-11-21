export interface IpLookupResult {
  ip: string
  type: string
  country: string
  countryCode: string
  region: string
  city: string
  isp: string
  org: string
  asn: number | null
  timezone: string
  timezoneUtc: string
  latitude: number | null
  longitude: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown, fallback = '-'): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

const IPV4_PATTERN =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

const MAX_CACHE_ENTRIES = 50
const resultCache = new Map<string, IpLookupResult>()

function isValidIpv6(value: string): boolean {
  if (!value.includes(':')) return false
  try {
    new URL(`http://[${value}]/`)
    return true
  } catch {
    return false
  }
}

export function isValidIpAddress(value: string): boolean {
  return IPV4_PATTERN.test(value) || isValidIpv6(value)
}

function rememberResult(key: string, result: IpLookupResult): void {
  resultCache.delete(key)
  resultCache.set(key, result)
  if (resultCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = resultCache.keys().next().value
    if (oldestKey !== undefined) resultCache.delete(oldestKey)
  }
}

// Lookups of a specific IP are cached for the session; the visitor's own IP is always re-fetched since it can change (VPN, network switch).
export async function fetchIpInfo(
  query?: string,
  signal?: AbortSignal,
): Promise<IpLookupResult> {
  const trimmed = query?.trim() ?? ''
  if (!trimmed) {
    return requestIpInfo('https://ipwho.is/', signal)
  }

  if (!isValidIpAddress(trimmed)) {
    throw new Error('Format alamat IP tidak valid. Contoh: 8.8.8.8 atau 2001:4860:4860::8888.')
  }

  const cacheKey = trimmed.toLowerCase()
  const cached = resultCache.get(cacheKey)
  if (cached) return cached

  const result = await requestIpInfo(`https://ipwho.is/${encodeURIComponent(trimmed)}`, signal)
  rememberResult(cacheKey, result)
  return result
}

async function requestIpInfo(endpoint: string, signal?: AbortSignal): Promise<IpLookupResult> {
  let response: Response
  try {
    response = await fetch(endpoint, { signal })
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error('Gagal terhubung ke layanan lookup IP. Periksa koneksi internet kamu.')
  }

  if (response.status === 429) {
    throw new Error('Batas permintaan tercapai (rate limit). Coba lagi beberapa saat.')
  }

  if (!response.ok) {
    throw new Error(`Permintaan gagal dengan status HTTP ${response.status}.`)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error('Format respons layanan tidak valid.')
  }
  if (!isRecord(data)) {
    throw new Error('Format respons layanan tidak valid.')
  }

  if (data.success === false) {
    const apiMessage = typeof data.message === 'string' ? data.message : 'IP tidak ditemukan.'
    throw new Error(`Gagal memuat data IP: ${apiMessage}`)
  }

  if (typeof data.ip !== 'string' || !data.ip) {
    throw new Error('Data IP tidak ditemukan dalam respons API.')
  }

  const connection = isRecord(data.connection) ? data.connection : {}
  const timezoneObj = isRecord(data.timezone) ? data.timezone : {}

  return {
    ip: data.ip,
    type: asString(data.type),
    country: asString(data.country),
    countryCode: asString(data.country_code, ''),
    region: asString(data.region),
    city: asString(data.city),
    isp: asString(connection.isp),
    org: asString(connection.org),
    asn: asNumber(connection.asn),
    timezone: asString(timezoneObj.id),
    timezoneUtc: asString(timezoneObj.utc, ''),
    latitude: asNumber(data.latitude),
    longitude: asNumber(data.longitude),
  }
}
