interface NativeBase64Bytes {
  toBase64(): string
}

interface NativeBase64Constructor {
  fromBase64(input: string): Uint8Array
}

const CHUNK_SIZE = 0x8000

const textEncoder = new TextEncoder()
const utf8Decoder = new TextDecoder('utf-8', { fatal: true })

function hasNativeToBase64(bytes: Uint8Array): bytes is Uint8Array & NativeBase64Bytes {
  return typeof (bytes as Uint8Array & Partial<NativeBase64Bytes>).toBase64 === 'function'
}

function getNativeFromBase64(): NativeBase64Constructor['fromBase64'] | null {
  const ctor = Uint8Array as typeof Uint8Array & Partial<NativeBase64Constructor>
  return typeof ctor.fromBase64 === 'function' ? ctor.fromBase64.bind(Uint8Array) : null
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (hasNativeToBase64(bytes)) {
    return bytes.toBase64()
  }

  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE))
  }
  return btoa(binary)
}

function base64ToBytes(cleaned: string): Uint8Array {
  const nativeFromBase64 = getNativeFromBase64()
  if (nativeFromBase64) {
    return nativeFromBase64(cleaned)
  }

  const binary = atob(cleaned)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function encodeBase64(text: string): string {
  return bytesToBase64(textEncoder.encode(text))
}

export function decodeBase64(encoded: string): string {
  const cleaned = encoded.replace(/\s+/g, '')
  if (!cleaned) {
    return ''
  }

  let bytes: Uint8Array
  try {
    bytes = base64ToBytes(cleaned)
  } catch {
    throw new Error('Input bukan string Base64 yang valid.')
  }

  try {
    return utf8Decoder.decode(bytes)
  } catch {
    throw new Error('Hasil decode tidak berupa teks UTF-8 yang valid.')
  }
}

export function base64UrlToBytes(encoded: string): Uint8Array<ArrayBuffer> {
  const normalized = encoded.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  if (normalized.length % 4 === 1) {
    throw new Error('Input bukan string Base64URL yang valid.')
  }

  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  try {
    return new Uint8Array(base64ToBytes(padded))
  } catch {
    throw new Error('Input bukan string Base64URL yang valid.')
  }
}

export function decodeBase64Url(encoded: string): string {
  const bytes = base64UrlToBytes(encoded)
  try {
    return utf8Decoder.decode(bytes)
  } catch {
    throw new Error('Hasil decode tidak berupa teks UTF-8 yang valid.')
  }
}
