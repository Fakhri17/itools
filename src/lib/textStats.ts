export interface TextStats {
  characters: number
  charactersNoSpaces: number
  words: number
  sentences: number
  paragraphs: number
  lines: number
  readingTimeSeconds: number
}

export type LimitStatus = 'empty' | 'ok' | 'near' | 'over'

const WORDS_PER_MINUTE = 200
const NEAR_LIMIT_RATIO = 0.9
const WHITESPACE = /\s/u

function createSegmenter(granularity: Intl.SegmenterOptions['granularity']): Intl.Segmenter | null {
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') return null
  return new Intl.Segmenter('id', { granularity })
}

const graphemeSegmenter = createSegmenter('grapheme')
const wordSegmenter = createSegmenter('word')
const sentenceSegmenter = createSegmenter('sentence')

function countCharacters(text: string): { total: number; nonSpace: number } {
  let total = 0
  let nonSpace = 0
  const units = graphemeSegmenter
    ? Array.from(graphemeSegmenter.segment(text), (item) => item.segment)
    : Array.from(text)

  for (const unit of units) {
    total++
    if (!WHITESPACE.test(unit)) nonSpace++
  }
  return { total, nonSpace }
}

function countWords(text: string): number {
  if (!wordSegmenter) return text.split(/\s+/u).filter(Boolean).length

  let count = 0
  for (const item of wordSegmenter.segment(text)) {
    if (item.isWordLike) count++
  }
  return count
}

function countSentences(text: string): number {
  if (!sentenceSegmenter) {
    return text.split(/[.!?…]+(?=\s|$)|\n\s*\n/u).filter((part) => part.trim()).length
  }

  let count = 0
  for (const item of sentenceSegmenter.segment(text)) {
    if (item.segment.trim()) count++
  }
  return count
}

function countParagraphs(text: string): number {
  return text.split(/\n\s*\n/u).filter((part) => part.trim()).length
}

function countLines(text: string): number {
  return text === '' ? 0 : text.split(/\r\n|\r|\n/u).length
}

export function analyzeText(text: string): TextStats {
  const { total, nonSpace } = countCharacters(text)
  const words = countWords(text)

  return {
    characters: total,
    charactersNoSpaces: nonSpace,
    words,
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    lines: countLines(text),
    readingTimeSeconds: Math.ceil((words / WORDS_PER_MINUTE) * 60),
  }
}

export function getLimitStatus(count: number, limit: number): LimitStatus {
  if (count === 0) return 'empty'
  if (count > limit) return 'over'
  if (count >= limit * NEAR_LIMIT_RATIO) return 'near'
  return 'ok'
}
