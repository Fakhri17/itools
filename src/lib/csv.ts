export type CsvDelimiter = ',' | ';' | '\t' | '|'
export type CsvDelimiterOption = CsvDelimiter | 'auto'
export type CsvDirection = 'csv-to-json' | 'json-to-csv'

export interface CsvToJsonOptions {
  delimiter: CsvDelimiterOption
  header: boolean
  inferTypes: boolean
}

export interface JsonToCsvOptions {
  delimiter: CsvDelimiter
}

export type CsvTask =
  | { direction: 'csv-to-json'; input: string; options: CsvToJsonOptions }
  | { direction: 'json-to-csv'; input: string; options: JsonToCsvOptions }

export type CsvTaskResult =
  | { ok: true; output: string; rows: number; columns: number; delimiter: CsvDelimiter }
  | { ok: false; error: string }

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

export const CSV_DELIMITERS: readonly CsvDelimiter[] = [',', ';', '\t', '|']
const NUMBER_PATTERN = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

export function detectDelimiter(text: string): CsvDelimiter {
  const counts = new Map<CsvDelimiter, number>(CSV_DELIMITERS.map((delimiter) => [delimiter, 0]))
  let inQuotes = false
  let lines = 0
  for (let i = 0; i < text.length && lines < 10; i++) {
    const char = text[i]
    if (char === '"') inQuotes = !inQuotes
    else if (!inQuotes && (char === '\n' || char === '\r')) lines++
    else if (!inQuotes && counts.has(char as CsvDelimiter)) {
      counts.set(char as CsvDelimiter, (counts.get(char as CsvDelimiter) ?? 0) + 1)
    }
  }

  let best: CsvDelimiter = ','
  let bestCount = 0
  for (const [delimiter, count] of counts) {
    if (count > bestCount) {
      best = delimiter
      bestCount = count
    }
  }
  return best
}

export function parseCsv(input: string, delimiter: CsvDelimiter): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let line = 1
  let i = 0

  const endRow = (): void => {
    row.push(field)
    if (row.length > 1 || row[0] !== '') rows.push(row)
    row = []
    field = ''
  }

  while (i < text.length) {
    const char = text[i]

    if (char === '"' && field === '') {
      const quoteLine = line
      i++
      for (;;) {
        const next = text.indexOf('"', i)
        if (next === -1) throw new Error(`Tanda kutip yang dibuka di baris ${quoteLine} tidak ditutup.`)
        const chunk = text.slice(i, next)
        line += chunk.split('\n').length - 1
        field += chunk
        if (text[next + 1] === '"') {
          field += '"'
          i = next + 2
        } else {
          i = next + 1
          break
        }
      }
      continue
    }

    if (char === delimiter) {
      row.push(field)
      field = ''
      i++
    } else if (char === '\n' || char === '\r') {
      endRow()
      i += char === '\r' && text[i + 1] === '\n' ? 2 : 1
      line++
    } else {
      field += char
      i++
    }
  }

  if (field !== '' || row.length > 0) endRow()
  return rows
}

function inferValue(value: string): JsonValue {
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null') return null
  if (NUMBER_PATTERN.test(value)) {
    const number = Number(value)
    if (Number.isFinite(number) && (!Number.isInteger(number) || Number.isSafeInteger(number))) return number
  }
  return value
}

function uniqueHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>()
  return headers.map((raw, index) => {
    const base = raw.trim() || `kolom_${index + 1}`
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}_${count + 1}`
  })
}

export function csvToJson(input: string, options: CsvToJsonOptions): CsvTaskResult {
  const delimiter = options.delimiter === 'auto' ? detectDelimiter(input) : options.delimiter
  const rows = parseCsv(input, delimiter)
  const convert = (value: string): JsonValue => (options.inferTypes ? inferValue(value) : value)
  const columns = rows.reduce((max, row) => Math.max(max, row.length), 0)

  if (!options.header) {
    const data = rows.map((row) => row.map(convert))
    return { ok: true, output: JSON.stringify(data, null, 2), rows: data.length, columns, delimiter }
  }

  const [headerRow = [], ...body] = rows
  const headers = uniqueHeaders(headerRow)
  for (let index = headers.length; index < columns; index++) headers.push(`kolom_${index + 1}`)

  const data = body.map((row) => {
    const record: Record<string, JsonValue> = {}
    headers.forEach((header, index) => {
      record[header] = convert(row[index] ?? '')
    })
    return record
  })
  return { ok: true, output: JSON.stringify(data, null, 2), rows: data.length, columns: headers.length, delimiter }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function escapeCell(value: string, delimiter: CsvDelimiter): string {
  const needsQuotes =
    value.includes(delimiter) || /["\r\n]/.test(value) || value !== value.trim()
  return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value
}

export function jsonToCsv(input: string, options: JsonToCsvOptions): CsvTaskResult {
  let data: unknown
  try {
    data = JSON.parse(input)
  } catch (err: unknown) {
    throw new Error(`JSON tidak valid: ${err instanceof Error ? err.message : 'format salah'}`)
  }

  const items: unknown[] = Array.isArray(data) ? data : [data]
  if (items.length === 0) throw new Error('Array JSON kosong, tidak ada data untuk dikonversi.')

  let table: unknown[][]
  if (items.every(isRecord)) {
    const headers: string[] = []
    const known = new Set<string>()
    for (const item of items) {
      for (const key of Object.keys(item)) {
        if (!known.has(key)) {
          known.add(key)
          headers.push(key)
        }
      }
    }
    table = [headers, ...items.map((item) => headers.map((header) => item[header]))]
  } else {
    table = items.map((item) => (Array.isArray(item) ? item : [item]))
  }

  const { delimiter } = options
  const output = table.map((row) => row.map((cell) => escapeCell(cellText(cell), delimiter)).join(delimiter)).join('\n')
  const columns = table.reduce((max, row) => Math.max(max, row.length), 0)
  const rows = items.every(isRecord) ? table.length - 1 : table.length
  return { ok: true, output, rows, columns, delimiter }
}

export function runCsvTask(task: CsvTask): CsvTaskResult {
  try {
    return task.direction === 'csv-to-json' ? csvToJson(task.input, task.options) : jsonToCsv(task.input, task.options)
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal mengonversi data.' }
  }
}
