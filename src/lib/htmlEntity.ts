export type NumericEntityFormat = 'decimal' | 'hex'

export interface HtmlEncodeOptions {
  encodeNonAscii: boolean
  numericFormat: NumericEntityFormat
}

const BASIC_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

const ENTITY_PATTERN = /&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]{1,31}));?/g
const MAX_CODE_POINT = 0x10ffff
const REPLACEMENT_CHARACTER = '�'

function numericEntity(codePoint: number, format: NumericEntityFormat): string {
  return format === 'hex' ? `&#x${codePoint.toString(16).toUpperCase()};` : `&#${codePoint};`
}

export function encodeHtmlEntities(text: string, options: HtmlEncodeOptions): string {
  let result = ''
  for (const char of text) {
    const basic = BASIC_ENTITIES[char]
    if (basic) {
      result += basic
      continue
    }
    const codePoint = char.codePointAt(0) ?? 0
    result += options.encodeNonAscii && codePoint > 0x7e ? numericEntity(codePoint, options.numericFormat) : char
  }
  return result
}

function fromCodePoint(codePoint: number): string {
  if (codePoint === 0 || codePoint > MAX_CODE_POINT || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
    return REPLACEMENT_CHARACTER
  }
  return String.fromCodePoint(codePoint)
}

export type NamedEntityResolver = (name: string) => string | null

export function createDomEntityResolver(): NamedEntityResolver {
  const cache = new Map<string, string | null>()
  const element = document.createElement('textarea')
  return (name) => {
    const cached = cache.get(name)
    if (cached !== undefined) return cached
    element.innerHTML = `&${name};`
    const decoded = element.value === `&${name};` ? null : element.value
    cache.set(name, decoded)
    return decoded
  }
}

export function decodeHtmlEntities(text: string, resolveNamed: NamedEntityResolver): string {
  return text.replace(ENTITY_PATTERN, (match, decimal: string | undefined, hex: string | undefined, name: string | undefined) => {
    if (decimal !== undefined) return fromCodePoint(Number(decimal))
    if (hex !== undefined) return fromCodePoint(parseInt(hex, 16))
    if (name !== undefined && match.endsWith(';')) return resolveNamed(name) ?? match
    return match
  })
}
