export const HASH_ALGORITHMS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const

export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number]

export type HashResults = Record<HashAlgorithm, string>

// Web Crypto has no streaming digest, so the whole file must fit in memory.
export const MAX_HASH_FILE_SIZE = 1024 * 1024 * 1024

const HEX_TABLE = Array.from({ length: 256 }, (_, byte) => byte.toString(16).padStart(2, '0'))

const textEncoder = new TextEncoder()

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let hex = ''
  for (const byte of bytes) {
    hex += HEX_TABLE[byte]
  }
  return hex
}

export async function hashBuffer(data: BufferSource): Promise<HashResults> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('The Web Crypto API is not available in this browser environment.')
  }

  const entries = await Promise.all(
    HASH_ALGORITHMS.map(async (algorithm) => {
      const digest = await crypto.subtle.digest(algorithm, data)
      return [algorithm, bufferToHex(digest)] as const
    }),
  )

  return Object.fromEntries(entries) as HashResults
}

export async function hashText(text: string): Promise<HashResults> {
  return hashBuffer(textEncoder.encode(text))
}

export async function hashFile(file: File): Promise<HashResults> {
  if (file.size > MAX_HASH_FILE_SIZE) {
    throw new Error('File is too large. The maximum size that can be hashed is 1 GB.')
  }

  let buffer: ArrayBuffer
  try {
    buffer = await file.arrayBuffer()
  } catch {
    throw new Error('Failed to read the file. Make sure it still exists and is accessible.')
  }

  return hashBuffer(buffer)
}
