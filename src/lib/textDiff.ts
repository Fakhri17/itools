export type DiffMode = 'line' | 'word'
export type EditType = 'equal' | 'insert' | 'delete'

export interface DiffOptions {
  mode: DiffMode
  ignoreCase: boolean
  ignoreWhitespace: boolean
}

export interface DiffRequest {
  original: string
  modified: string
  options: DiffOptions
}

export interface LineDiffRow {
  type: EditType
  oldNumber: number | null
  newNumber: number | null
  text: string
}

export interface WordDiffSegment {
  type: EditType
  text: string
}

interface DiffSummary {
  added: number
  removed: number
  simplified: boolean
}

export type DiffResult =
  | ({ mode: 'line'; rows: LineDiffRow[] } & DiffSummary)
  | ({ mode: 'word'; segments: WordDiffSegment[] } & DiffSummary)

interface Edit {
  type: EditType
  oldIndex: number
  newIndex: number
}

export const MAX_DIFF_INPUT_CHARS = 2_000_000
const DIFF_TIMEOUT_MS = 3000
const LINE_BREAK = /\r\n|\r|\n/
const WORD_TOKEN = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu
const WHITESPACE_ONLY = /^\s+$/

class DiffContext {
  simplified = false
  readonly edits: Edit[] = []

  constructor(
    private readonly a: Int32Array,
    private readonly b: Int32Array,
    private readonly deadline: number,
  ) {}

  private push(type: EditType, oldIndex: number, newIndex: number): void {
    this.edits.push({ type, oldIndex, newIndex })
  }

  private replaceAll(aStart: number, aEnd: number, bStart: number, bEnd: number): void {
    for (let i = aStart; i < aEnd; i++) this.push('delete', i, bStart)
    for (let j = bStart; j < bEnd; j++) this.push('insert', aEnd, j)
  }

  diff(aStart: number, aEnd: number, bStart: number, bEnd: number): void {
    const { a, b } = this
    while (aStart < aEnd && bStart < bEnd && a[aStart] === b[bStart]) {
      this.push('equal', aStart++, bStart++)
    }

    let suffix = 0
    while (aStart < aEnd - suffix && bStart < bEnd - suffix && a[aEnd - 1 - suffix] === b[bEnd - 1 - suffix]) {
      suffix++
    }
    const aStop = aEnd - suffix
    const bStop = bEnd - suffix

    if (aStart === aStop || bStart === bStop) {
      this.replaceAll(aStart, aStop, bStart, bStop)
    } else {
      const split = this.bisect(aStart, aStop, bStart, bStop)
      if (split) {
        this.diff(aStart, split[0], bStart, split[1])
        this.diff(split[0], aStop, split[1], bStop)
      } else {
        this.replaceAll(aStart, aStop, bStart, bStop)
      }
    }

    for (let offset = 0; offset < suffix; offset++) {
      this.push('equal', aStop + offset, bStop + offset)
    }
  }

  // Myers' middle-snake search (linear space); returns null when no useful split exists or time runs out.
  private bisect(aStart: number, aEnd: number, bStart: number, bEnd: number): [number, number] | null {
    const { a, b } = this
    const n = aEnd - aStart
    const m = bEnd - bStart
    const maxD = Math.ceil((n + m) / 2)
    const offset = maxD
    const size = 2 * maxD + 2
    const forward = new Int32Array(size).fill(-1)
    const backward = new Int32Array(size).fill(-1)
    forward[offset + 1] = 0
    backward[offset + 1] = 0
    const delta = n - m
    const checkOnForward = delta % 2 !== 0
    let k1Start = 0
    let k1End = 0
    let k2Start = 0
    let k2End = 0

    const accept = (x: number, y: number): [number, number] | null => {
      if ((x === 0 && y === 0) || (x === n && y === m)) return null
      return [aStart + x, bStart + y]
    }

    for (let d = 0; d < maxD; d++) {
      if (Date.now() > this.deadline) {
        this.simplified = true
        return null
      }

      for (let k1 = -d + k1Start; k1 <= d - k1End; k1 += 2) {
        const index = offset + k1
        let x1 =
          k1 === -d || (k1 !== d && (forward[index - 1] ?? -1) < (forward[index + 1] ?? -1))
            ? (forward[index + 1] ?? 0)
            : (forward[index - 1] ?? 0) + 1
        let y1 = x1 - k1
        while (x1 < n && y1 < m && a[aStart + x1] === b[bStart + y1]) {
          x1++
          y1++
        }
        forward[index] = x1
        if (x1 > n) {
          k1End += 2
        } else if (y1 > m) {
          k1Start += 2
        } else if (checkOnForward) {
          const reverseIndex = offset + delta - k1
          const reverseX = backward[reverseIndex] ?? -1
          if (reverseIndex >= 0 && reverseIndex < size && reverseX !== -1 && x1 >= n - reverseX) {
            return accept(x1, y1)
          }
        }
      }

      for (let k2 = -d + k2Start; k2 <= d - k2End; k2 += 2) {
        const index = offset + k2
        let x2 =
          k2 === -d || (k2 !== d && (backward[index - 1] ?? -1) < (backward[index + 1] ?? -1))
            ? (backward[index + 1] ?? 0)
            : (backward[index - 1] ?? 0) + 1
        let y2 = x2 - k2
        while (x2 < n && y2 < m && a[aEnd - x2 - 1] === b[bEnd - y2 - 1]) {
          x2++
          y2++
        }
        backward[index] = x2
        if (x2 > n) {
          k2End += 2
        } else if (y2 > m) {
          k2Start += 2
        } else if (!checkOnForward) {
          const forwardIndex = offset + delta - k2
          const x1 = forward[forwardIndex] ?? -1
          if (forwardIndex >= 0 && forwardIndex < size && x1 !== -1) {
            const y1 = offset + x1 - forwardIndex
            if (x1 >= n - x2) return accept(x1, y1)
          }
        }
      }
    }

    return null
  }
}

function normalizeToken(token: string, options: DiffOptions): string {
  let key = token
  if (options.ignoreWhitespace) {
    key = options.mode === 'line' ? key.trim().replace(/\s+/g, ' ') : WHITESPACE_ONLY.test(key) ? ' ' : key
  }
  return options.ignoreCase ? key.toLocaleLowerCase() : key
}

function toIds(tokens: string[], options: DiffOptions, dictionary: Map<string, number>): Int32Array {
  const ids = new Int32Array(tokens.length)
  tokens.forEach((token, index) => {
    const key = normalizeToken(token, options)
    let id = dictionary.get(key)
    if (id === undefined) {
      id = dictionary.size
      dictionary.set(key, id)
    }
    ids[index] = id
  })
  return ids
}

function tokenize(text: string, mode: DiffMode): string[] {
  if (text === '') return []
  return mode === 'line' ? text.split(LINE_BREAK) : (text.match(WORD_TOKEN) ?? [])
}

function computeEdits(oldTokens: string[], newTokens: string[], options: DiffOptions): DiffContext {
  const dictionary = new Map<string, number>()
  const context = new DiffContext(
    toIds(oldTokens, options, dictionary),
    toIds(newTokens, options, dictionary),
    Date.now() + DIFF_TIMEOUT_MS,
  )
  context.diff(0, oldTokens.length, 0, newTokens.length)
  return context
}

export function computeDiff({ original, modified, options }: DiffRequest): DiffResult {
  if (original.length > MAX_DIFF_INPUT_CHARS || modified.length > MAX_DIFF_INPUT_CHARS) {
    throw new Error(`Each text can be at most ${MAX_DIFF_INPUT_CHARS.toLocaleString('en-US')} characters.`)
  }

  const oldTokens = tokenize(original, options.mode)
  const newTokens = tokenize(modified, options.mode)
  const { edits, simplified } = computeEdits(oldTokens, newTokens, options)

  let added = 0
  let removed = 0

  if (options.mode === 'line') {
    const rows: LineDiffRow[] = edits.map((edit) => {
      if (edit.type === 'insert') added++
      if (edit.type === 'delete') removed++
      return {
        type: edit.type,
        oldNumber: edit.type === 'insert' ? null : edit.oldIndex + 1,
        newNumber: edit.type === 'delete' ? null : edit.newIndex + 1,
        text: (edit.type === 'delete' ? oldTokens[edit.oldIndex] : newTokens[edit.newIndex]) ?? '',
      }
    })
    return { mode: 'line', rows, added, removed, simplified }
  }

  const segments: WordDiffSegment[] = []
  for (const edit of edits) {
    const text = (edit.type === 'delete' ? oldTokens[edit.oldIndex] : newTokens[edit.newIndex]) ?? ''
    const countable = !WHITESPACE_ONLY.test(text)
    if (countable && edit.type === 'insert') added++
    if (countable && edit.type === 'delete') removed++

    const last = segments[segments.length - 1]
    if (last && last.type === edit.type) last.text += text
    else segments.push({ type: edit.type, text })
  }
  return { mode: 'word', segments, added, removed, simplified }
}
