export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const chunkSize = 0x8000
  let binary = ''

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }

  return btoa(binary)
}

export function decodeBase64(encoded: string): string {
  const cleaned = encoded.replace(/\s+/g, '')
  if (!cleaned) {
    return ''
  }

  let binary: string
  try {
    binary = atob(cleaned)
  } catch {
    throw new Error('Input bukan string Base64 yang valid.')
  }

  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Hasil decode tidak berupa teks UTF-8 yang valid.')
  }
}
