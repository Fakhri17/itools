export type UrlCodecScope = 'component' | 'full'

export interface UrlCodecOptions {
  scope: UrlCodecScope
  formEncoding: boolean
}

export function encodeUrl(text: string, { scope, formEncoding }: UrlCodecOptions): string {
  try {
    if (scope === 'full') return encodeURI(text)
    const encoded = encodeURIComponent(text)
    return formEncoding ? encoded.replace(/%20/g, '+') : encoded
  } catch {
    throw new Error('Teks berisi karakter Unicode yang rusak (surrogate tunggal) sehingga tidak bisa di-encode.')
  }
}

export function decodeUrl(text: string, { scope, formEncoding }: UrlCodecOptions): string {
  const prepared = formEncoding ? text.replace(/\+/g, ' ') : text
  try {
    return scope === 'full' ? decodeURI(prepared) : decodeURIComponent(prepared)
  } catch {
    throw new Error(
      'Ada urutan persen (%) yang tidak valid: "%" harus diikuti 2 digit heksadesimal dan membentuk karakter UTF-8 yang utuh.',
    )
  }
}

export interface UrlQueryParam {
  key: string
  value: string
}

export interface ParsedUrl {
  href: string
  protocol: string
  username: string
  password: string
  hostname: string
  port: string
  origin: string
  pathname: string
  search: string
  hash: string
  params: UrlQueryParam[]
}

function toUrl(input: string): URL {
  const candidates = input.includes('://') ? [input] : [input, `https://${input}`]
  for (const candidate of candidates) {
    try {
      return new URL(candidate)
    } catch {
      continue
    }
  }
  throw new Error('URL tidak valid. Pastikan formatnya benar, contoh: https://contoh.com/halaman?q=1')
}

export function parseUrl(input: string): ParsedUrl {
  const trimmed = input.trim()
  if (!trimmed) {
    throw new Error('URL masih kosong.')
  }

  const url = toUrl(trimmed)
  return {
    href: url.href,
    protocol: url.protocol,
    username: decodeSafely(url.username),
    password: decodeSafely(url.password),
    hostname: url.hostname,
    port: url.port,
    origin: url.origin,
    pathname: decodeSafely(url.pathname),
    search: url.search,
    hash: decodeSafely(url.hash),
    params: Array.from(url.searchParams, ([key, value]) => ({ key, value })),
  }
}

function decodeSafely(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
