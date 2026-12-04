export type LineSortMode = 'none' | 'asc' | 'desc' | 'length-asc' | 'length-desc' | 'reverse'

export interface LineToolOptions {
  sort: LineSortMode
  dedupe: boolean
  caseSensitive: boolean
  naturalSort: boolean
  trim: boolean
  removeEmpty: boolean
}

export interface LineToolTask {
  input: string
  options: LineToolOptions
}

export interface LineToolResult {
  output: string
  inputLines: number
  outputLines: number
  duplicatesRemoved: number
  emptyRemoved: number
}

export function processLines({ input, options }: LineToolTask): LineToolResult {
  if (!input) {
    return { output: '', inputLines: 0, outputLines: 0, duplicatesRemoved: 0, emptyRemoved: 0 }
  }

  let lines = input.split(/\r?\n/)
  const inputLines = lines.length

  if (options.trim) lines = lines.map((line) => line.trim())

  let emptyRemoved = 0
  if (options.removeEmpty) {
    const before = lines.length
    lines = lines.filter((line) => line.trim() !== '')
    emptyRemoved = before - lines.length
  }

  let duplicatesRemoved = 0
  if (options.dedupe) {
    const seen = new Set<string>()
    const unique: string[] = []
    for (const line of lines) {
      const key = options.caseSensitive ? line : line.toLocaleLowerCase('id-ID')
      if (seen.has(key)) continue
      seen.add(key)
      unique.push(line)
    }
    duplicatesRemoved = lines.length - unique.length
    lines = unique
  }

  const collator = new Intl.Collator('id-ID', {
    numeric: options.naturalSort,
    sensitivity: options.caseSensitive ? 'variant' : 'base',
  })

  switch (options.sort) {
    case 'asc':
      lines.sort(collator.compare)
      break
    case 'desc':
      lines.sort((a, b) => collator.compare(b, a))
      break
    case 'length-asc':
      lines.sort((a, b) => a.length - b.length || collator.compare(a, b))
      break
    case 'length-desc':
      lines.sort((a, b) => b.length - a.length || collator.compare(a, b))
      break
    case 'reverse':
      lines.reverse()
      break
  }

  return { output: lines.join('\n'), inputLines, outputLines: lines.length, duplicatesRemoved, emptyRemoved }
}
