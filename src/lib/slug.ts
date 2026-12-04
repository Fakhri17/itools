export type SlugSeparator = '-' | '_' | '.'

export interface SlugOptions {
  separator: SlugSeparator
  lowercase: boolean
  maxLength: number | null
}

const SPECIAL_LETTERS: Record<string, string> = {
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  ø: 'o',
  Ø: 'O',
  œ: 'oe',
  Œ: 'OE',
  đ: 'd',
  Đ: 'D',
  ł: 'l',
  Ł: 'L',
  þ: 'th',
  Þ: 'TH',
}

function truncate(slug: string, separator: string, maxLength: number): string {
  if (slug.length <= maxLength) return slug
  const cut = slug.slice(0, maxLength)
  const lastSeparator = cut.lastIndexOf(separator)
  return (lastSeparator > 0 && slug[maxLength] !== separator ? cut.slice(0, lastSeparator) : cut).replace(
    new RegExp(`\\${separator}+$`),
    '',
  )
}

export function slugify(text: string, options: SlugOptions): string {
  const { separator } = options
  let slug = text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[ßæÆøØœŒđĐłŁþÞ]/g, (char) => SPECIAL_LETTERS[char] ?? char)
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, separator)
    .replace(new RegExp(`^\\${separator}+|\\${separator}+$`, 'g'), '')

  if (options.lowercase) slug = slug.toLowerCase()
  if (options.maxLength) slug = truncate(slug, separator, options.maxLength)
  return slug
}

export function slugifyLines(text: string, options: SlugOptions): string {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => slugify(line, options))
    .join('\n')
}
