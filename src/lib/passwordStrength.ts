import { scoreFromEntropy, type PasswordStrength } from './password'

export interface CharacterClasses {
  lowercase: boolean
  uppercase: boolean
  numbers: boolean
  symbols: boolean
  other: boolean
}

export interface CrackTimeEstimate {
  scenario: string
  guessesPerSecond: number
  duration: string
}

export interface PasswordAnalysis {
  strength: PasswordStrength
  length: number
  poolSize: number
  classes: CharacterClasses
  warnings: string[]
  suggestions: string[]
  crackTimes: CrackTimeEstimate[]
}

type PatternKind = 'common-word' | 'keyboard' | 'year' | 'sequence' | 'repeat'

export const MAX_PASSWORD_LENGTH = 256

const COMMON_PASSWORDS = [
  '123456', '12345678', '123456789', '1234567890', '12345', '1234', '1234567', '111111', '000000', '123123',
  '654321', '123321', '112233', '121212', '666666', '696969', '7777777', '987654321', '159753', 'password',
  'password1', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', 'qwer', 'asdf', 'asdfgh', 'zxcvbn', 'zxcvbnm',
  '1qaz2wsx', 'zaq12wsx', 'qazwsx', '123qwe', 'abc123', 'admin', 'administrator', 'root', 'toor', 'user',
  'guest', 'test', 'testing', 'login', 'welcome', 'default', 'changeme', 'letmein', 'trustno1', 'access',
  'master', 'secret', 'iloveyou', 'love', 'princess', 'sunshine', 'dragon', 'monkey', 'shadow', 'superman',
  'batman', 'football', 'baseball', 'soccer', 'hockey', 'starwars', 'pokemon', 'naruto', 'sasuke', 'doraemon',
  'minecraft', 'freedom', 'whatever', 'computer', 'samsung', 'google', 'facebook', 'instagram', 'whatsapp',
  'tiktok', 'barcelona', 'liverpool', 'manchester', 'arsenal', 'chelsea', 'juventus', 'sayang', 'sayangku',
  'cinta', 'cintaku', 'bismillah', 'alhamdulillah', 'assalamualaikum', 'indonesia', 'merdeka', 'garuda',
  'rahasia', 'katasandi', 'sandi', 'jakarta', 'bandung', 'surabaya', 'persib', 'persija', 'kucing', 'bunga',
]

const COMMON_SET = new Set(COMMON_PASSWORDS)
const COMMON_WORDS = COMMON_PASSWORDS.filter((word) => /^[a-z]{4,}$/.test(word)).sort((a, b) => b.length - a.length)

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const KEYBOARD_PATTERNS = [...KEYBOARD_ROWS, ...KEYBOARD_ROWS.map((row) => [...row].reverse().join(''))]

const LEET: Record<string, string> = {
  '4': 'a', '@': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't', '+': 't',
}

const POOL = { lowercase: 26, uppercase: 26, numbers: 10, symbols: 33, other: 100 } as const

const WARNINGS: Record<PatternKind, string> = {
  'common-word': 'Contains a word or name commonly used in passwords.',
  keyboard: 'Contains a keyboard pattern like "qwerty" or "asdf".',
  year: 'Contains a year (such as a birth year) that is easy to guess.',
  sequence: 'Contains a sequence like "abc" or "123".',
  repeat: 'Contains repeated characters or chunks.',
}

const SCENARIOS: readonly { scenario: string; guessesPerSecond: number }[] = [
  { scenario: 'Online, throttled (100 guesses/hour)', guessesPerSecond: 100 / 3600 },
  { scenario: 'Online, unthrottled (10 guesses/second)', guessesPerSecond: 10 },
  { scenario: 'Offline, slow hash like bcrypt', guessesPerSecond: 1e4 },
  { scenario: 'Offline, fast hash on a GPU', guessesPerSecond: 1e10 },
]

const TIME_UNITS: readonly { seconds: number; one: string; other: string }[] = [
  { seconds: 3_153_600_000, one: 'century', other: 'centuries' },
  { seconds: 31_536_000, one: 'year', other: 'years' },
  { seconds: 2_628_000, one: 'month', other: 'months' },
  { seconds: 86_400, one: 'day', other: 'days' },
  { seconds: 3600, one: 'hour', other: 'hours' },
  { seconds: 60, one: 'minute', other: 'minutes' },
  { seconds: 1, one: 'second', other: 'seconds' },
]

function detectClasses(chars: string[]): CharacterClasses {
  const classes: CharacterClasses = { lowercase: false, uppercase: false, numbers: false, symbols: false, other: false }
  for (const char of chars) {
    if (/[a-z]/.test(char)) classes.lowercase = true
    else if (/[A-Z]/.test(char)) classes.uppercase = true
    else if (/[0-9]/.test(char)) classes.numbers = true
    else if (/[\x20-\x7e]/.test(char)) classes.symbols = true
    else classes.other = true
  }
  return classes
}

function getPoolSize(classes: CharacterClasses): number {
  return (Object.keys(POOL) as (keyof CharacterClasses)[]).reduce(
    (total, key) => total + (classes[key] ? POOL[key] : 0),
    0,
  )
}

function formatDuration(seconds: number): string {
  if (seconds < 1) return 'less than 1 second'
  if (seconds / 31_536_000 >= 1e6) return 'more than 1 million years'
  for (const unit of TIME_UNITS) {
    if (seconds >= unit.seconds) {
      const value = Math.round(seconds / unit.seconds)
      return `± ${value.toLocaleString('en-US')} ${value === 1 ? unit.one : unit.other}`
    }
  }
  return 'less than 1 second'
}

class PatternScanner {
  readonly covered: boolean[]
  readonly found = new Set<PatternKind>()
  cost = 0

  constructor(length: number) {
    this.covered = new Array<boolean>(length).fill(false)
  }

  isFree(start: number, end: number): boolean {
    for (let i = start; i < end; i++) if (this.covered[i]) return false
    return true
  }

  mark(start: number, end: number, kind: PatternKind, cost: number): void {
    for (let i = start; i < end; i++) this.covered[i] = true
    this.found.add(kind)
    this.cost += cost
  }

  get uncoveredCount(): number {
    return this.covered.filter((value) => !value).length
  }
}

function matchesAt(source: string[], start: number, word: ArrayLike<string>): boolean {
  if (start + word.length > source.length) return false
  for (let k = 0; k < word.length; k++) if (source[start + k] !== word[k]) return false
  return true
}

function scanCommonWords(normalized: string[], scanner: PatternScanner): void {
  const wordCost = Math.log2(COMMON_PASSWORDS.length) + 1
  for (const word of COMMON_WORDS) {
    for (let i = 0; i + word.length <= normalized.length; i++) {
      if (scanner.isFree(i, i + word.length) && matchesAt(normalized, i, word)) {
        scanner.mark(i, i + word.length, 'common-word', wordCost)
      }
    }
  }
}

function scanKeyboard(lower: string[], scanner: PatternScanner): void {
  const baseCost = Math.log2(KEYBOARD_PATTERNS.length * 10)
  let i = 0
  while (i < lower.length) {
    let best = 0
    for (const pattern of KEYBOARD_PATTERNS) {
      let length = 0
      while (i + length < lower.length && pattern.includes(lower.slice(i, i + length + 1).join(''))) length++
      best = Math.max(best, length)
    }
    if (best >= 4 && scanner.isFree(i, i + best)) {
      scanner.mark(i, i + best, 'keyboard', baseCost + Math.log2(best))
      i += best
    } else {
      i++
    }
  }
}

function scanYears(chars: string[], scanner: PatternScanner): void {
  for (let i = 0; i + 4 <= chars.length; i++) {
    if (/^(19|20)\d\d$/.test(chars.slice(i, i + 4).join('')) && scanner.isFree(i, i + 4)) {
      scanner.mark(i, i + 4, 'year', Math.log2(150))
      i += 3
    }
  }
}

function scanSequences(lower: string[], scanner: PatternScanner): void {
  let i = 0
  while (i < lower.length - 2) {
    const first = lower[i]?.codePointAt(0) ?? 0
    const step = (lower[i + 1]?.codePointAt(0) ?? 0) - first
    let end = i + 1
    if (step === 1 || step === -1) {
      while (end < lower.length && (lower[end]?.codePointAt(0) ?? 0) - (lower[end - 1]?.codePointAt(0) ?? 0) === step) {
        end++
      }
    }
    const isAlphanumeric = lower.slice(i, end).every((char) => /^[a-z0-9]$/.test(char))
    if (end - i >= 3 && isAlphanumeric && scanner.isFree(i, end)) {
      scanner.mark(i, end, 'sequence', Math.log2(36) + Math.log2(end - i) + 1)
      i = end
    } else {
      i++
    }
  }
}

function scanRepeats(lower: string[], charCost: number, scanner: PatternScanner): void {
  let i = 0
  while (i < lower.length) {
    let end = i + 1
    while (end < lower.length && lower[end] === lower[i]) end++
    if (end - i >= 3 && scanner.isFree(i, end)) {
      scanner.mark(i, end, 'repeat', charCost + Math.log2(end - i))
      i = end
    } else {
      i++
    }
  }

  for (let start = 0; start < lower.length; start++) {
    for (let size = Math.floor((lower.length - start) / 2); size >= 2; size--) {
      const block = lower.slice(start, start + size)
      let repeats = 1
      while (matchesAt(lower, start + repeats * size, block)) repeats++
      const end = start + repeats * size
      if (repeats >= 2 && scanner.isFree(start + size, end)) {
        scanner.mark(start + size, end, 'repeat', Math.log2(repeats))
        start = end - 1
        break
      }
    }
  }
}

export function analyzePassword(password: string): PasswordAnalysis | null {
  const chars = Array.from(password).slice(0, MAX_PASSWORD_LENGTH)
  if (chars.length === 0) return null

  const classes = detectClasses(chars)
  const poolSize = Math.max(getPoolSize(classes), 2)
  const charCost = Math.log2(poolSize)
  const lower = chars.map((char) => char.toLowerCase())
  const normalized = lower.map((char) => LEET[char] ?? char)
  const warnings: string[] = []

  let entropy: number
  if (COMMON_SET.has(lower.join('')) || COMMON_SET.has(normalized.join(''))) {
    entropy = Math.log2(COMMON_PASSWORDS.length)
    warnings.push('This is one of the most common passwords and is usually guessed first.')
  } else {
    const scanner = new PatternScanner(chars.length)
    scanCommonWords(normalized, scanner)
    scanKeyboard(lower, scanner)
    scanYears(chars, scanner)
    scanSequences(lower, scanner)
    scanRepeats(lower, charCost, scanner)
    entropy = Math.min(scanner.cost + scanner.uncoveredCount * charCost, chars.length * charCost)
    for (const kind of scanner.found) warnings.push(WARNINGS[kind])
  }

  const activeClasses = Object.values(classes).filter(Boolean).length
  if (chars.length < 8) warnings.push('Too short. Passwords under 8 characters are easy to crack.')
  if (activeClasses === 1) warnings.push('Uses only one type of character.')

  const strength = scoreFromEntropy(Math.round(entropy))
  const suggestions: string[] = []
  if (chars.length < 12) suggestions.push('Use at least 12 characters.')
  if (!classes.uppercase) suggestions.push('Add uppercase letters.')
  if (!classes.numbers) suggestions.push('Add numbers.')
  if (!classes.symbols) suggestions.push('Add symbols like ! # % or &.')
  if (strength.score < 3) {
    suggestions.push('Try a passphrase: 4 unrelated random words are stronger and easier to remember.')
  }
  suggestions.push('Use a different password for every account.')

  const averageGuesses = 2 ** strength.entropyBits / 2
  const crackTimes = SCENARIOS.map((item) => ({
    ...item,
    duration: formatDuration(averageGuesses / item.guessesPerSecond),
  }))

  return { strength, length: chars.length, poolSize, classes, warnings, suggestions, crackTimes }
}
