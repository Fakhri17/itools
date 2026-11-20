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

export async function fetchIpInfo(
  query?: string,
  signal?: AbortSignal,
): Promise<IpLookupResult> {
  const trimmed = query?.trim() ?? ''
  const endpoint = trimmed
    ? `https://ipwho.is/${encodeURIComponent(trimmed)}`
    : 'https://ipwho.is/'

  let response: Response
  try {
    response = await fetch(endpoint, { signal })
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error('Gagal terhubung ke layanan ipwho.is. Periksa koneksi internet kamu.')
  }

  if (response.status === 429) {
    throw new Error('Batas permintaan ke ipwho.is tercapai (rate limit). Coba lagi beberapa saat.')
  }

  if (!response.ok) {
    throw new Error(`Permintaan gagal dengan status HTTP ${response.status}.`)
  }

  const data: unknown = await response.json()
  if (!isRecord(data)) {
    throw new Error('Format respons dari ipwho.is tidak valid.')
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
