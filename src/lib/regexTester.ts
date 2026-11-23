export const REGEX_FLAGS = [
  { flag: 'g', name: 'global', description: 'Cari semua kecocokan, bukan hanya yang pertama' },
  { flag: 'i', name: 'ignore case', description: 'Abaikan perbedaan huruf besar dan kecil' },
  { flag: 'm', name: 'multiline', description: '^ dan $ cocok di awal dan akhir setiap baris' },
  { flag: 's', name: 'dotAll', description: 'Titik (.) juga cocok dengan baris baru' },
  { flag: 'u', name: 'unicode', description: 'Aktifkan mode Unicode penuh' },
  { flag: 'y', name: 'sticky', description: 'Cocokkan hanya tepat dari posisi terakhir' },
] as const

export type RegexFlag = (typeof REGEX_FLAGS)[number]['flag']

export const MAX_REPORTED_MATCHES = 1000

export interface RegexGroup {
  name: string
  value: string | null
}

export interface RegexMatch {
  index: number
  end: number
  value: string
  groups: RegexGroup[]
}

export interface RegexTask {
  pattern: string
  flags: string
  text: string
  replacement: string | null
}

export type RegexTaskResult =
  | { ok: true; matches: RegexMatch[]; total: number; replaced: string | null }
  | { ok: false; error: string }

export function buildFlags(selected: ReadonlySet<RegexFlag>): string {
  return REGEX_FLAGS.map(({ flag }) => flag)
    .filter((flag) => selected.has(flag))
    .join('')
}

function toRegexMatch(match: RegExpMatchArray): RegexMatch {
  const index = match.index ?? 0
  const groups: RegexGroup[] = match
    .slice(1)
    .map((value, position) => ({ name: `$${position + 1}`, value: value ?? null }))

  for (const [name, value] of Object.entries(match.groups ?? {})) {
    groups.push({ name: `<${name}>`, value: value ?? null })
  }

  return { index, end: index + match[0].length, value: match[0], groups }
}

export function runRegexTask(task: RegexTask): RegexTaskResult {
  let regex: RegExp
  try {
    regex = new RegExp(task.pattern, task.flags)
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : 'sintaks tidak dikenali'
    return { ok: false, error: `Pola regex tidak valid: ${detail}` }
  }

  const matches: RegexMatch[] = []
  let total = 0

  if (regex.global) {
    for (const match of task.text.matchAll(regex)) {
      total += 1
      if (matches.length < MAX_REPORTED_MATCHES) matches.push(toRegexMatch(match))
    }
  } else {
    const match = regex.exec(task.text)
    if (match) {
      total = 1
      matches.push(toRegexMatch(match))
    }
  }

  regex.lastIndex = 0
  const replaced = task.replacement === null ? null : task.text.replace(regex, task.replacement)

  return { ok: true, matches, total, replaced }
}

export interface HighlightSegment {
  text: string
  matchNumber: number | null
}

export function buildHighlightSegments(text: string, matches: readonly RegexMatch[]): HighlightSegment[] {
  const segments: HighlightSegment[] = []
  let cursor = 0

  matches.forEach((match, position) => {
    if (match.end === match.index || match.index < cursor) return
    if (match.index > cursor) segments.push({ text: text.slice(cursor, match.index), matchNumber: null })
    segments.push({ text: text.slice(match.index, match.end), matchNumber: position + 1 })
    cursor = match.end
  })

  if (cursor < text.length) segments.push({ text: text.slice(cursor), matchNumber: null })
  return segments
}
