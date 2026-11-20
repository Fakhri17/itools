export const HASH_ALGORITHMS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const

export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number]

export type HashResults = Record<HashAlgorithm, string>

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let hex = ''
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex
}

export async function hashBuffer(buffer: ArrayBuffer): Promise<HashResults> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API tidak tersedia di lingkungan browser ini.')
  }

  const entries = await Promise.all(
    HASH_ALGORITHMS.map(async (algorithm) => {
      const digest = await crypto.subtle.digest(algorithm, buffer)
      return [algorithm, bufferToHex(digest)] as const
    }),
  )

  return Object.fromEntries(entries) as HashResults
}

export async function hashText(text: string): Promise<HashResults> {
  const encoded = new TextEncoder().encode(text)
  return hashBuffer(encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength))
}

export async function hashFile(file: File): Promise<HashResults> {
  const buffer = await file.arrayBuffer()
  return hashBuffer(buffer)
}
