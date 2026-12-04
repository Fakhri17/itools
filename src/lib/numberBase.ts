export const MIN_BASE = 2
export const MAX_BASE = 36
export const MAX_INPUT_DIGITS = 10_000

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const NATIVE_PREFIX: Partial<Record<number, string>> = { 2: '0b', 8: '0o', 16: '0x' }

export function isValidBase(base: number): boolean {
  return Number.isInteger(base) && base >= MIN_BASE && base <= MAX_BASE
}

function stripPrefix(digits: string, base: number): string {
  const prefix = NATIVE_PREFIX[base]
  return prefix && digits.toLowerCase().startsWith(prefix) ? digits.slice(prefix.length) : digits
}

export function parseInteger(raw: string, base: number): bigint {
  if (!isValidBase(base)) throw new Error(`Base must be an integer from ${MIN_BASE} to ${MAX_BASE}.`)

  let digits = raw.trim().replace(/[\s_]/g, '')
  let negative = false
  if (digits.startsWith('-') || digits.startsWith('+')) {
    negative = digits.startsWith('-')
    digits = digits.slice(1)
  }
  digits = stripPrefix(digits, base).toLowerCase()

  if (!digits) throw new Error('Enter a number to convert.')
  if (digits.length > MAX_INPUT_DIGITS) {
    throw new Error(`Numbers can be at most ${MAX_INPUT_DIGITS.toLocaleString('en-US')} digits long.`)
  }

  for (const char of digits) {
    const value = DIGITS.indexOf(char)
    if (value === -1 || value >= base) {
      throw new Error(`Character "${char}" is not valid in base ${base}.`)
    }
  }

  const prefix = NATIVE_PREFIX[base]
  let value: bigint
  if (base === 10) {
    value = BigInt(digits)
  } else if (prefix) {
    value = BigInt(prefix + digits)
  } else {
    const bigBase = BigInt(base)
    value = 0n
    for (const char of digits) value = value * bigBase + BigInt(DIGITS.indexOf(char))
  }
  return negative ? -value : value
}

export function formatInteger(value: bigint, base: number, uppercase = false): string {
  const text = value.toString(base)
  return uppercase ? text.toUpperCase() : text
}

export function bitLength(value: bigint): number {
  const magnitude = value < 0n ? -value : value
  return magnitude === 0n ? 1 : magnitude.toString(2).length
}
