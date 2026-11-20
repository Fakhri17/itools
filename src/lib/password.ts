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

function randomIndex(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buffer = new Uint32Array(1)
  let value = 0
  do {
    crypto.getRandomValues(buffer)
    value = buffer[0] ?? 0
  } while (value >= limit)
  return value % max
}

function filterPool(chars: string, excludeAmbiguous: boolean): string {
  return excludeAmbiguous ? chars.replace(AMBIGUOUS, '') : chars
}

export function generatePassword(options: PasswordOptions): string {
  const pools: string[] = []
  if (options.lowercase) pools.push(filterPool(LOWERCASE, options.excludeAmbiguous))
  if (options.uppercase) pools.push(filterPool(UPPERCASE, options.excludeAmbiguous))
  if (options.numbers) pools.push(filterPool(NUMBERS, options.excludeAmbiguous))
  if (options.symbols) pools.push(filterPool(SYMBOLS, options.excludeAmbiguous))

  const activePools = pools.filter((pool) => pool.length > 0)
  if (activePools.length === 0) {
    throw new Error('Pilih minimal satu jenis karakter.')
  }

  const length = Math.max(4, Math.min(128, Math.floor(options.length)))
  const combined = activePools.join('')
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

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Kosong', entropyBits: 0 }
  }

  let poolSize = 0
  if (/[a-z]/.test(password)) poolSize += 26
  if (/[A-Z]/.test(password)) poolSize += 26
  if (/[0-9]/.test(password)) poolSize += 10
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 26

  const entropyBits = poolSize > 0 ? Math.round(password.length * Math.log2(poolSize)) : 0

  if (entropyBits < 36) return { score: 1, label: 'Lemah', entropyBits }
  if (entropyBits < 60) return { score: 2, label: 'Cukup', entropyBits }
  if (entropyBits < 85) return { score: 3, label: 'Kuat', entropyBits }
  return { score: 4, label: 'Sangat Kuat', entropyBits }
}
