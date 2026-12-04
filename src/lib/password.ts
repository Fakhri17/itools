export interface PasswordOptions {
  length: number
  lowercase: boolean
  uppercase: boolean
  numbers: boolean
  symbols: boolean
  excludeAmbiguous: boolean
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  entropyBits: number
}

const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const NUMBERS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>?'
const AMBIGUOUS = /[il1Lo0O]/g

const MIN_LENGTH = 4
const MAX_LENGTH = 128

// Rejection sampling keeps indices unbiased; values come from one batched getRandomValues call.
function createRandomIndex(batchSize: number): (max: number) => number {
  const buffer = new Uint32Array(batchSize)
  let cursor = buffer.length

  function nextUint32(): number {
    if (cursor >= buffer.length) {
      crypto.getRandomValues(buffer)
      cursor = 0
    }
    return buffer[cursor++] ?? 0
  }

  return (max: number): number => {
    const limit = Math.floor(0x100000000 / max) * max
    let value = nextUint32()
    while (value >= limit) value = nextUint32()
    return value % max
  }
}

function filterPool(chars: string, excludeAmbiguous: boolean): string {
  return excludeAmbiguous ? chars.replace(AMBIGUOUS, '') : chars
}

function getActivePools(options: PasswordOptions): string[] {
  const pools: string[] = []
  if (options.lowercase) pools.push(filterPool(LOWERCASE, options.excludeAmbiguous))
  if (options.uppercase) pools.push(filterPool(UPPERCASE, options.excludeAmbiguous))
  if (options.numbers) pools.push(filterPool(NUMBERS, options.excludeAmbiguous))
  if (options.symbols) pools.push(filterPool(SYMBOLS, options.excludeAmbiguous))
  return pools.filter((pool) => pool.length > 0)
}

export function getCharacterPoolSize(options: PasswordOptions): number {
  return getActivePools(options).reduce((total, pool) => total + pool.length, 0)
}

export function generatePassword(options: PasswordOptions): string {
  const activePools = getActivePools(options)
  if (activePools.length === 0) {
    throw new Error('Select at least one character type.')
  }

  const length = Math.max(MIN_LENGTH, Math.min(MAX_LENGTH, Math.floor(options.length)))
  const combined = activePools.join('')
  const randomIndex = createRandomIndex(length * 2)
  const chars: string[] = []

  for (const pool of activePools) {
    if (chars.length < length) {
      chars.push(pool[randomIndex(pool.length)] ?? '')
    }
  }

  while (chars.length < length) {
    chars.push(combined[randomIndex(combined.length)] ?? '')
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    const temp = chars[i] ?? ''
    chars[i] = chars[j] ?? ''
    chars[j] = temp
  }

  return chars.join('')
}

export function evaluatePasswordStrength(password: string, poolSize: number): PasswordStrength {
  if (!password || poolSize <= 1) {
    return { score: 0, label: 'Empty', entropyBits: 0 }
  }

  return scoreFromEntropy(Math.round(password.length * Math.log2(poolSize)))
}

export function scoreFromEntropy(entropyBits: number): PasswordStrength {
  if (entropyBits < 36) return { score: 1, label: 'Weak', entropyBits }
  if (entropyBits < 60) return { score: 2, label: 'Fair', entropyBits }
  if (entropyBits < 85) return { score: 3, label: 'Strong', entropyBits }
  return { score: 4, label: 'Very Strong', entropyBits }
}
