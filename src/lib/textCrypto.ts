import { base64UrlToBytes, bytesToBase64 } from './base64'

const FORMAT_VERSION = 1
export const PBKDF2_ITERATIONS = 600_000
const MAX_ITERATIONS = 5_000_000
const SALT_BYTES = 16
const IV_BYTES = 12
const AUTH_TAG_BYTES = 16
const PARAMS_BYTES = 5
const HEADER_BYTES = PARAMS_BYTES + SALT_BYTES + IV_BYTES

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

export function isTextCryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && typeof crypto.subtle?.deriveKey === 'function'
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage,
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  )
}

function assertPassphrase(passphrase: string): void {
  if (!passphrase) throw new Error('Masukkan kata sandi.')
}

export async function encryptText(plaintext: string, passphrase: string): Promise<string> {
  assertPassphrase(passphrase)
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))

  const params = new Uint8Array(PARAMS_BYTES)
  params[0] = FORMAT_VERSION
  new DataView(params.buffer).setUint32(1, PBKDF2_ITERATIONS)

  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS, 'encrypt')
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: params }, key, encoder.encode(plaintext)),
  )

  const output = new Uint8Array(HEADER_BYTES + ciphertext.length)
  output.set(params, 0)
  output.set(salt, PARAMS_BYTES)
  output.set(iv, PARAMS_BYTES + SALT_BYTES)
  output.set(ciphertext, HEADER_BYTES)
  return bytesToBase64(output)
}

export async function decryptText(payload: string, passphrase: string): Promise<string> {
  assertPassphrase(passphrase)

  let bytes: Uint8Array<ArrayBuffer>
  try {
    bytes = base64UrlToBytes(payload)
  } catch {
    throw new Error('Teks terenkripsi bukan Base64 yang valid.')
  }
  if (bytes.length < HEADER_BYTES + AUTH_TAG_BYTES) throw new Error('Teks terenkripsi tidak lengkap.')
  if (bytes[0] !== FORMAT_VERSION) throw new Error('Format teks terenkripsi tidak dikenali.')

  const iterations = new DataView(bytes.buffer, bytes.byteOffset).getUint32(1)
  if (iterations < 1 || iterations > MAX_ITERATIONS) throw new Error('Format teks terenkripsi tidak dikenali.')

  const params = bytes.slice(0, PARAMS_BYTES)
  const salt = bytes.slice(PARAMS_BYTES, PARAMS_BYTES + SALT_BYTES)
  const iv = bytes.slice(PARAMS_BYTES + SALT_BYTES, HEADER_BYTES)
  const ciphertext = bytes.slice(HEADER_BYTES)

  const key = await deriveKey(passphrase, salt, iterations, 'decrypt')
  let plaintext: ArrayBuffer
  try {
    plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: params }, key, ciphertext)
  } catch {
    throw new Error('Kata sandi salah atau teks terenkripsi sudah berubah.')
  }

  try {
    return decoder.decode(plaintext)
  } catch {
    throw new Error('Hasil dekripsi bukan teks UTF-8 yang valid.')
  }
}
