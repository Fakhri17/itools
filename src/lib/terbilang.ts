export type TerbilangCase = 'lower' | 'sentence' | 'title' | 'upper'

export interface TerbilangOptions {
  currency: boolean
  letterCase: TerbilangCase
}

export interface ParsedNumber {
  negative: boolean
  integer: string
  fraction: string
}

const DIGITS = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'] as const
const SCALES = [
  '',
  'ribu',
  'juta',
  'miliar',
  'triliun',
  'kuadriliun',
  'kuintiliun',
  'sekstiliun',
  'septiliun',
  'oktiliun',
  'noniliun',
  'desiliun',
] as const

export const MAX_INTEGER_DIGITS = SCALES.length * 3
export const MAX_FRACTION_DIGITS = 20

function digitWord(digit: number): string {
  return DIGITS[digit] ?? ''
}

function readHundreds(value: number): string[] {
  const words: string[] = []
  const hundreds = Math.floor(value / 100)
  const rest = value % 100

  if (hundreds === 1) words.push('seratus')
  else if (hundreds > 1) words.push(digitWord(hundreds), 'ratus')

  if (rest === 0) return words
  if (rest < 10) words.push(digitWord(rest))
  else if (rest === 10) words.push('sepuluh')
  else if (rest === 11) words.push('sebelas')
  else if (rest < 20) words.push(digitWord(rest - 10), 'belas')
  else {
    const tens = Math.floor(rest / 10)
    const ones = rest % 10
    words.push(digitWord(tens), 'puluh')
    if (ones > 0) words.push(digitWord(ones))
  }
  return words
}

function readInteger(digits: string): string[] {
  const trimmed = digits.replace(/^0+/, '')
  if (!trimmed) return ['nol']

  const groups: number[] = []
  for (let end = trimmed.length; end > 0; end -= 3) {
    groups.unshift(Number(trimmed.slice(Math.max(0, end - 3), end)))
  }

  const words: string[] = []
  groups.forEach((group, index) => {
    if (group === 0) return
    const scaleIndex = groups.length - 1 - index
    const scale = SCALES[scaleIndex] ?? ''
    if (scaleIndex === 1 && group === 1) {
      words.push('seribu')
      return
    }
    words.push(...readHundreds(group))
    if (scale) words.push(scale)
  })
  return words
}

export function parseIndonesianNumber(input: string): ParsedNumber {
  let text = input.trim().replace(/^rp\.?\s*/i, '').replace(/\s+/g, '')
  if (!text) throw new Error('Enter a number.')

  let negative = false
  if (text.startsWith('-')) {
    negative = true
    text = text.slice(1)
  }

  let integer: string
  let fraction = ''

  if (text.includes(',')) {
    const parts = text.split(',')
    if (parts.length > 2) throw new Error('Only one decimal comma is allowed.')
    integer = (parts[0] ?? '').replace(/\./g, '')
    fraction = parts[1] ?? ''
  } else {
    const dotCount = (text.match(/\./g) ?? []).length
    const looksLikeThousands = /^\d{1,3}(\.\d{3})+$/.test(text)
    if (dotCount === 0 || looksLikeThousands) {
      integer = text.replace(/\./g, '')
    } else if (dotCount === 1) {
      const [intPart = '', fracPart = ''] = text.split('.')
      integer = intPart
      fraction = fracPart
    } else {
      throw new Error('Unrecognized number format. Valid examples: 1.250.000 or 1250000,50')
    }
  }

  if (!integer) integer = '0'
  if (!/^\d+$/.test(integer) || (fraction !== '' && !/^\d+$/.test(fraction))) {
    throw new Error('Only digits, dots as thousands separators, and a comma as the decimal separator are allowed.')
  }

  const significant = integer.replace(/^0+/, '')
  if (significant.length > MAX_INTEGER_DIGITS) {
    throw new Error(`Number is too large. At most ${MAX_INTEGER_DIGITS} digits before the decimal comma.`)
  }
  if (fraction.length > MAX_FRACTION_DIGITS) {
    throw new Error(`At most ${MAX_FRACTION_DIGITS} digits after the decimal comma.`)
  }

  const isZero = !significant && !/[1-9]/.test(fraction)
  return { negative: negative && !isZero, integer: significant || '0', fraction }
}

function applyCase(text: string, letterCase: TerbilangCase): string {
  switch (letterCase) {
    case 'upper':
      return text.toLocaleUpperCase('id-ID')
    case 'title':
      return text.replace(/(^|\s)(\S)/g, (_, space: string, char: string) => space + char.toLocaleUpperCase('id-ID'))
    case 'sentence':
      return text.charAt(0).toLocaleUpperCase('id-ID') + text.slice(1)
    default:
      return text
  }
}

export function toTerbilang(input: string, options: TerbilangOptions): string {
  const { negative, integer, fraction } = parseIndonesianNumber(input)
  const words: string[] = []

  if (negative) words.push('minus')
  words.push(...readInteger(integer))
  if (fraction) {
    words.push('koma', ...Array.from(fraction, (char) => digitWord(Number(char))))
  }
  if (options.currency) words.push('rupiah')

  return applyCase(words.join(' '), options.letterCase)
}

export function formatNumberInput(raw: string): string {
  const negative = raw.trimStart().startsWith('-')
  const cleaned = raw.replace(/[^\d,]/g, '')
  const commaIndex = cleaned.indexOf(',')
  const integerRaw = commaIndex === -1 ? cleaned : cleaned.slice(0, commaIndex)
  const fraction =
    commaIndex === -1 ? null : cleaned.slice(commaIndex + 1).replace(/,/g, '').slice(0, MAX_FRACTION_DIGITS)

  let integer = integerRaw.replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS)
  if (!integer && fraction !== null) integer = '0'

  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${negative ? '-' : ''}${grouped}${fraction !== null ? `,${fraction}` : ''}`
}

export function formatIndonesianNumber({ negative, integer, fraction }: ParsedNumber): string {
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${negative ? '-' : ''}${grouped}${fraction ? `,${fraction}` : ''}`
}
