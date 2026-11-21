export const MIN_UUID_COUNT = 1
export const MAX_UUID_COUNT = 100

export interface UuidFormatOptions {
  uppercase: boolean
  hyphens: boolean
}

const HEX_TABLE = Array.from({ length: 256 }, (_, byte) => byte.toString(16).padStart(2, '0'))

// crypto.randomUUID only exists in secure contexts (HTTPS/localhost); e.g. LAN access over http lacks it.
function randomUuidV4(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80

  let hex = ''
  for (const byte of bytes) hex += HEX_TABLE[byte]

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function isValidUuidCount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_UUID_COUNT &&
    value <= MAX_UUID_COUNT
  )
}

export function generateUuids(count: number): string[] {
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.min(MAX_UUID_COUNT, Math.floor(count)))
    : 0
  return Array.from({ length: safeCount }, randomUuidV4)
}

export function formatUuid(uuid: string, options: UuidFormatOptions): string {
  const withHyphens = options.hyphens ? uuid : uuid.replaceAll('-', '')
  return options.uppercase ? withHyphens.toUpperCase() : withHyphens
}
