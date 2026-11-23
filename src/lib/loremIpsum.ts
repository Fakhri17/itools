export type LoremUnit = 'paragraphs' | 'sentences' | 'words'

export interface LoremOptions {
  unit: LoremUnit
  count: number
  startWithLorem: boolean
  asHtml: boolean
}

export const LOREM_LIMITS: Record<LoremUnit, number> = {
  paragraphs: 100,
  sentences: 500,
  words: 10_000,
}

const OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit'
const OPENING_WORDS = OPENING.replace(',', '').toLowerCase().split(' ')

const WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do', 'eiusmod',
  'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam',
  'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate', 'velit', 'esse', 'cillum',
  'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt',
  'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum', 'praesent', 'luctus',
  'mauris', 'vitae', 'ultricies', 'leo', 'integer', 'malesuada', 'nunc', 'vel', 'risus', 'feugiat',
  'pretium', 'nibh', 'ipsum', 'cras', 'fermentum', 'odio', 'eu', 'facilisis', 'morbi', 'tristique',
  'senectus', 'netus', 'fames', 'ac', 'turpis', 'egestas', 'pellentesque', 'habitant', 'vivamus', 'arcu',
  'felis', 'bibendum', 'neque', 'gravida', 'quam', 'viverra', 'orci', 'sagittis', 'purus', 'semper',
  'eget', 'duis', 'tellus', 'at', 'urna', 'condimentum', 'mattis', 'aenean', 'pharetra', 'vulputate',
]

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function randomWord(): string {
  return WORDS[randomInt(0, WORDS.length - 1)] ?? 'lorem'
}

function randomWords(count: number): string[] {
  return Array.from({ length: count }, randomWord)
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function buildSentence(words: string[]): string {
  const withCommas = words.map((word, index) =>
    index > 2 && index < words.length - 2 && Math.random() < 0.1 ? `${word},` : word,
  )
  return `${capitalize(withCommas.join(' '))}.`
}

function randomSentence(): string {
  return buildSentence(randomWords(randomInt(6, 14)))
}

function sentences(count: number, startWithLorem: boolean): string[] {
  const result = Array.from({ length: count }, randomSentence)
  if (startWithLorem && count > 0) result[0] = `${OPENING}.`
  return result
}

function paragraph(startWithLorem: boolean): string {
  return sentences(randomInt(4, 7), startWithLorem).join(' ')
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function generateLorem(options: LoremOptions): string {
  const count = Math.min(Math.max(1, Math.floor(options.count)), LOREM_LIMITS[options.unit])
  let blocks: string[]

  if (options.unit === 'paragraphs') {
    blocks = Array.from({ length: count }, (_, index) => paragraph(options.startWithLorem && index === 0))
  } else if (options.unit === 'sentences') {
    blocks = [sentences(count, options.startWithLorem).join(' ')]
  } else {
    const words = randomWords(count)
    if (options.startWithLorem) OPENING_WORDS.slice(0, count).forEach((word, index) => (words[index] = word))
    blocks = [`${capitalize(words.join(' '))}.`]
  }

  return options.asHtml
    ? blocks.map((block) => `<p>${escapeHtml(block)}</p>`).join('\n')
    : blocks.join('\n\n')
}
