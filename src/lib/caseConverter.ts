export type CaseId =
  | 'lower'
  | 'upper'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'constant'
  | 'kebab'
  | 'dot'

export interface CaseOption {
  id: CaseId
  label: string
  example: string
}

export const CASE_OPTIONS: readonly CaseOption[] = [
  { id: 'lower', label: 'lowercase', example: 'sample text here' },
  { id: 'upper', label: 'UPPERCASE', example: 'SAMPLE TEXT HERE' },
  { id: 'title', label: 'Title Case', example: 'Sample Text Here' },
  { id: 'sentence', label: 'Sentence case', example: 'Sample text here' },
  { id: 'camel', label: 'camelCase', example: 'sampleTextHere' },
  { id: 'pascal', label: 'PascalCase', example: 'SampleTextHere' },
  { id: 'snake', label: 'snake_case', example: 'sample_text_here' },
  { id: 'constant', label: 'CONSTANT_CASE', example: 'SAMPLE_TEXT_HERE' },
  { id: 'kebab', label: 'kebab-case', example: 'sample-text-here' },
  { id: 'dot', label: 'dot.case', example: 'sample.text.here' },
]

const LOCALE = 'id'
const LINE_BREAK = /(\r\n|\r|\n)/

const lower = (value: string): string => value.toLocaleLowerCase(LOCALE)
const upper = (value: string): string => value.toLocaleUpperCase(LOCALE)

function capitalize(word: string): string {
  const [first = '', ...rest] = Array.from(word)
  return upper(first) + lower(rest.join(''))
}

export function splitWords(text: string): string[] {
  return text
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

function toTitleCase(text: string): string {
  return lower(text).replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (_, prefix: string, letter: string) => prefix + upper(letter))
}

function toSentenceCase(text: string): string {
  return lower(text).replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (_, prefix: string, letter: string) => prefix + upper(letter))
}

function joinWords(line: string, id: CaseId): string {
  const words = splitWords(line)
  switch (id) {
    case 'camel':
      return words.map((word, index) => (index === 0 ? lower(word) : capitalize(word))).join('')
    case 'pascal':
      return words.map(capitalize).join('')
    case 'snake':
      return words.map(lower).join('_')
    case 'constant':
      return words.map(upper).join('_')
    case 'kebab':
      return words.map(lower).join('-')
    default:
      return words.map(lower).join('.')
  }
}

export function convertCase(text: string, id: CaseId): string {
  switch (id) {
    case 'lower':
      return lower(text)
    case 'upper':
      return upper(text)
    case 'title':
      return toTitleCase(text)
    case 'sentence':
      return toSentenceCase(text)
    default:
      return text
        .split(LINE_BREAK)
        .map((part, index) => (index % 2 === 1 ? part : joinWords(part, id)))
        .join('')
  }
}
