import { base64UrlToBytes, decodeBase64Url } from './base64'

export type JsonObject = Record<string, unknown>

export interface DecodedJwt {
  header: JsonObject
  payload: JsonObject
  parts: [header: string, payload: string, signature: string]
  signingInput: string
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function decodeSegment(segment: string, label: string): JsonObject {
  if (!segment) {
    throw new Error(`Bagian ${label} kosong.`)
  }

  let text: string
  try {
    text = decodeBase64Url(segment)
  } catch {
    throw new Error(`Bagian ${label} bukan Base64URL yang valid.`)
  }

  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(`Bagian ${label} bukan JSON yang valid.`)
  }

  if (!isJsonObject(value)) {
    throw new Error(`Bagian ${label} harus berupa objek JSON.`)
  }
  return value
}

export function normalizeToken(input: string): string {
  return input.trim().replace(/^bearer\s+/i, '').replace(/\s+/g, '')
}

export function decodeJwt(input: string): DecodedJwt {
  const token = normalizeToken(input)
  const parts = token.split('.')

  if (parts.length === 5) {
    throw new Error('Token ini berformat JWE (terenkripsi) dan tidak bisa dibaca tanpa kunci dekripsi.')
  }

  const [header, payload, signature] = parts
  if (parts.length !== 3 || header === undefined || payload === undefined || signature === undefined) {
    throw new Error(`JWT harus terdiri dari 3 bagian yang dipisah titik, ditemukan ${parts.length} bagian.`)
  }

  return {
    header: decodeSegment(header, 'header'),
    payload: decodeSegment(payload, 'payload'),
    parts: [header, payload, signature],
    signingInput: `${header}.${payload}`,
  }
}

export const TIME_CLAIMS = ['exp', 'nbf', 'iat'] as const
export type TimeClaimName = (typeof TIME_CLAIMS)[number]

export const REGISTERED_CLAIMS: Record<string, string> = {
  iss: 'Penerbit token (issuer)',
  sub: 'Subjek atau pemilik token (subject)',
  aud: 'Penerima yang dituju (audience)',
  exp: 'Waktu kedaluwarsa (expiration)',
  nbf: 'Mulai berlaku (not before)',
  iat: 'Waktu dibuat (issued at)',
  jti: 'ID unik token (JWT ID)',
}

export function getNumericDate(payload: JsonObject, claim: TimeClaimName): number | null {
  const value = payload[claim]
  return typeof value === 'number' && Number.isFinite(value) ? value * 1000 : null
}

export type TokenValidity =
  | { state: 'expired'; atMs: number }
  | { state: 'not-yet-valid'; atMs: number }
  | { state: 'valid'; untilMs: number | null }

export function getTokenValidity(payload: JsonObject, nowMs: number): TokenValidity {
  const exp = getNumericDate(payload, 'exp')
  const nbf = getNumericDate(payload, 'nbf')

  if (exp !== null && nowMs >= exp) return { state: 'expired', atMs: exp }
  if (nbf !== null && nowMs < nbf) return { state: 'not-yet-valid', atMs: nbf }
  return { state: 'valid', untilMs: exp }
}

export const SUPPORTED_ALGORITHMS = [
  'HS256',
  'HS384',
  'HS512',
  'RS256',
  'RS384',
  'RS512',
  'PS256',
  'PS384',
  'PS512',
  'ES256',
  'ES384',
  'ES512',
] as const

export type JwtAlgorithm = (typeof SUPPORTED_ALGORITHMS)[number]

export function isSupportedAlgorithm(value: unknown): value is JwtAlgorithm {
  return typeof value === 'string' && (SUPPORTED_ALGORITHMS as readonly string[]).includes(value)
}

export function isHmacAlgorithm(alg: JwtAlgorithm): boolean {
  return alg.startsWith('HS')
}

export type SecretEncoding = 'utf8' | 'base64'

interface AlgorithmParams {
  importParams: RsaHashedImportParams | EcKeyImportParams | HmacImportParams
  verifyParams: AlgorithmIdentifier | RsaPssParams | EcdsaParams
}

function getAlgorithmParams(alg: JwtAlgorithm): AlgorithmParams {
  const bits = alg.slice(2) as '256' | '384' | '512'
  const hash = `SHA-${bits}`

  switch (alg.slice(0, 2)) {
    case 'HS':
      return { importParams: { name: 'HMAC', hash }, verifyParams: 'HMAC' }
    case 'RS':
      return {
        importParams: { name: 'RSASSA-PKCS1-v1_5', hash },
        verifyParams: 'RSASSA-PKCS1-v1_5',
      }
    case 'PS':
      return {
        importParams: { name: 'RSA-PSS', hash },
        verifyParams: { name: 'RSA-PSS', saltLength: Number(bits) / 8 },
      }
    default: {
      const namedCurve = bits === '512' ? 'P-521' : `P-${bits}`
      return {
        importParams: { name: 'ECDSA', namedCurve },
        verifyParams: { name: 'ECDSA', hash },
      }
    }
  }
}

const textEncoder = new TextEncoder()

function pemToSpki(pem: string): Uint8Array<ArrayBuffer> {
  if (/-----BEGIN RSA PUBLIC KEY-----/.test(pem)) {
    throw new Error('Format PKCS#1 (BEGIN RSA PUBLIC KEY) belum didukung. Gunakan format SPKI (BEGIN PUBLIC KEY).')
  }
  if (/-----BEGIN CERTIFICATE-----/.test(pem)) {
    throw new Error('Sertifikat X.509 belum didukung. Gunakan public key berformat SPKI (BEGIN PUBLIC KEY).')
  }
  if (/PRIVATE KEY-----/.test(pem)) {
    throw new Error('Yang dimasukkan adalah private key. Untuk verifikasi cukup pakai public key.')
  }

  const match = /-----BEGIN PUBLIC KEY-----([\s\S]+?)-----END PUBLIC KEY-----/.exec(pem)
  if (!match?.[1]) {
    throw new Error('Public key harus berformat PEM (BEGIN PUBLIC KEY) atau JWK.')
  }

  try {
    return base64UrlToBytes(match[1])
  } catch {
    throw new Error('Isi PEM bukan Base64 yang valid.')
  }
}

function parseJwk(text: string, kid: unknown): JsonWebKey {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('JWK bukan JSON yang valid.')
  }

  if (isJsonObject(value) && Array.isArray(value.keys)) {
    const keys = value.keys.filter(isJsonObject)
    const found = keys.find((key) => kid !== undefined && key.kid === kid) ?? keys[0]
    if (!found) throw new Error('JWKS tidak berisi key apa pun.')
    value = found
  }

  if (!isJsonObject(value) || typeof value.kty !== 'string') {
    throw new Error('JWK harus berupa objek dengan properti "kty".')
  }
  if ('d' in value) {
    throw new Error('JWK yang dimasukkan berisi private key. Untuk verifikasi cukup pakai public key.')
  }

  // use/key_ops/alg can make importKey reject a key that is otherwise valid for verification.
  const publicJwk: JsonObject = { ...value }
  delete publicJwk.use
  delete publicJwk.key_ops
  delete publicJwk.alg
  return publicJwk as JsonWebKey
}

function decodeBase64Secret(secret: string): Uint8Array<ArrayBuffer> {
  try {
    return base64UrlToBytes(secret)
  } catch {
    throw new Error('Secret bukan Base64 yang valid.')
  }
}

async function importVerifyKey(
  alg: JwtAlgorithm,
  keyInput: string,
  secretEncoding: SecretEncoding,
  kid: unknown,
): Promise<CryptoKey> {
  const { importParams } = getAlgorithmParams(alg)

  if (isHmacAlgorithm(alg)) {
    const secret = secretEncoding === 'base64' ? decodeBase64Secret(keyInput) : textEncoder.encode(keyInput)
    if (secret.length === 0) throw new Error('Secret tidak boleh kosong.')
    return crypto.subtle.importKey('raw', secret, importParams, false, ['verify'])
  }

  const trimmed = keyInput.trim()
  try {
    if (trimmed.startsWith('{')) {
      return await crypto.subtle.importKey('jwk', parseJwk(trimmed, kid), importParams, false, ['verify'])
    }
    return await crypto.subtle.importKey('spki', pemToSpki(trimmed), importParams, false, ['verify'])
  } catch (error: unknown) {
    if (error instanceof Error && !(error instanceof DOMException)) throw error
    throw new Error(`Public key tidak cocok untuk algoritma ${alg}. Periksa jenis key dan kurvanya.`)
  }
}

export async function verifyJwtSignature(
  decoded: DecodedJwt,
  alg: JwtAlgorithm,
  keyInput: string,
  secretEncoding: SecretEncoding,
): Promise<boolean> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API tidak tersedia. Buka situs lewat HTTPS untuk memakai verifikasi.')
  }
  if (!keyInput.trim()) {
    throw new Error(isHmacAlgorithm(alg) ? 'Secret masih kosong.' : 'Public key masih kosong.')
  }

  const key = await importVerifyKey(alg, keyInput, secretEncoding, decoded.header.kid)

  let signature: Uint8Array<ArrayBuffer>
  try {
    signature = base64UrlToBytes(decoded.parts[2])
  } catch {
    throw new Error('Bagian signature bukan Base64URL yang valid.')
  }
  if (signature.length === 0) return false

  const { verifyParams } = getAlgorithmParams(alg)
  return crypto.subtle.verify(verifyParams, key, signature, textEncoder.encode(decoded.signingInput))
}
