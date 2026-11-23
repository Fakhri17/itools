export type CronFieldId = 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek'

interface FieldSpec {
  id: CronFieldId
  label: string
  min: number
  max: number
  names?: readonly string[]
}

interface CronPart {
  start: number
  end: number
  step: number
  wildcard: boolean
  openEnded: boolean
}

export interface CronField {
  id: CronFieldId
  label: string
  expression: string
  values: number[]
  wildcard: boolean
  parts: CronPart[]
}

export interface ParsedCron {
  expression: string
  fields: Record<CronFieldId, CronField>
}

const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const MONTH_ALIASES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DAY_ALIASES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const FIELD_SPECS: readonly FieldSpec[] = [
  { id: 'minute', label: 'Menit', min: 0, max: 59 },
  { id: 'hour', label: 'Jam', min: 0, max: 23 },
  { id: 'dayOfMonth', label: 'Tanggal', min: 1, max: 31 },
  { id: 'month', label: 'Bulan', min: 1, max: 12, names: MONTH_ALIASES },
  { id: 'dayOfWeek', label: 'Hari', min: 0, max: 7, names: DAY_ALIASES },
]

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

const SEARCH_YEARS = 30

function parseValue(raw: string, spec: FieldSpec): number {
  const nameIndex = spec.names?.indexOf(raw.toLowerCase()) ?? -1
  const value = nameIndex >= 0 ? nameIndex + spec.min : /^\d+$/.test(raw) ? Number(raw) : NaN
  if (!Number.isInteger(value) || value < spec.min || value > spec.max) {
    throw new Error(`Nilai "${raw}" pada kolom ${spec.label.toLowerCase()} harus ${spec.min}–${spec.max}.`)
  }
  return value
}

function parsePart(raw: string, spec: FieldSpec): CronPart {
  const [range = '', stepText, extra] = raw.split('/')
  if (extra !== undefined || range === '') throw new Error(`Bagian "${raw}" pada kolom ${spec.label.toLowerCase()} tidak valid.`)

  let step = 1
  if (stepText !== undefined) {
    step = /^\d+$/.test(stepText) ? Number(stepText) : 0
    if (step < 1) throw new Error(`Langkah "/${stepText}" pada kolom ${spec.label.toLowerCase()} harus angka positif.`)
  }

  if (range === '*') return { start: spec.min, end: spec.max, step, wildcard: true, openEnded: false }

  const [startText = '', endText, rest] = range.split('-')
  if (rest !== undefined) throw new Error(`Rentang "${range}" pada kolom ${spec.label.toLowerCase()} tidak valid.`)

  const start = parseValue(startText, spec)
  if (endText === undefined) {
    const openEnded = stepText !== undefined
    return { start, end: openEnded ? spec.max : start, step, wildcard: false, openEnded }
  }

  const end = parseValue(endText, spec)
  if (end < start) throw new Error(`Rentang "${range}" pada kolom ${spec.label.toLowerCase()} terbalik.`)
  return { start, end, step, wildcard: false, openEnded: false }
}

function parseField(expression: string, spec: FieldSpec): CronField {
  const parts = expression.split(',').map((part) => parsePart(part, spec))
  const values = new Set<number>()
  for (const part of parts) {
    for (let value = part.start; value <= part.end; value += part.step) {
      values.add(spec.id === 'dayOfWeek' && value === 7 ? 0 : value)
    }
  }
  return {
    id: spec.id,
    label: spec.label,
    expression,
    values: [...values].sort((a, b) => a - b),
    wildcard: parts.length === 1 && parts[0]?.wildcard === true && parts[0].step === 1,
    parts,
  }
}

export function parseCron(input: string): ParsedCron {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  if (!trimmed) throw new Error('Masukkan ekspresi cron.')

  const expanded = MACROS[trimmed.toLowerCase()] ?? trimmed
  if (expanded.startsWith('@')) throw new Error(`Makro "${trimmed}" tidak dikenali.`)

  const tokens = expanded.split(' ')
  if (tokens.length !== 5) {
    throw new Error(`Ekspresi cron harus berisi 5 kolom (menit jam tanggal bulan hari), bukan ${tokens.length}.`)
  }

  const fields = {} as Record<CronFieldId, CronField>
  FIELD_SPECS.forEach((spec, index) => {
    fields[spec.id] = parseField(tokens[index] ?? '', spec)
  })
  return { expression: expanded, fields }
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function joinList(items: string[], conjunction = 'dan'): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`
}

function formatFieldValue(id: CronFieldId, value: number): string {
  if (id === 'month') return MONTH_NAMES[value - 1] ?? String(value)
  if (id === 'dayOfWeek') return DAY_NAMES[value % 7] ?? String(value)
  if (id === 'hour') return `${pad(value)}:00`
  return String(value)
}

const UNIT: Record<CronFieldId, string> = {
  minute: 'menit',
  hour: 'jam',
  dayOfMonth: 'hari',
  month: 'bulan',
  dayOfWeek: 'hari',
}

function describeParts(field: CronField): string {
  const items = field.parts.map((part) => {
    const format = (value: number): string => formatFieldValue(field.id, value)
    if (part.wildcard) return part.step === 1 ? `setiap ${UNIT[field.id]}` : `setiap ${part.step} ${UNIT[field.id]}`
    if (part.start === part.end) return format(part.start)
    if (part.step === 1) return `${format(part.start)} sampai ${format(part.end)}`
    if (part.openEnded) return `setiap ${part.step} ${UNIT[field.id]} mulai ${format(part.start)}`
    return `setiap ${part.step} ${UNIT[field.id]} dari ${format(part.start)} sampai ${format(part.end)}`
  })
  return joinList(items)
}

function isSingleValues(field: CronField): boolean {
  return field.parts.every((part) => !part.wildcard && part.start === part.end)
}

function describeTime(minute: CronField, hour: CronField): string {
  if (isSingleValues(minute) && isSingleValues(hour) && minute.values.length * hour.values.length <= 6) {
    const times = hour.values.flatMap((h) => minute.values.map((m) => `${pad(h)}:${pad(m)}`))
    return `Pukul ${joinList(times)}`
  }

  let minutePhrase: string
  if (minute.wildcard) minutePhrase = 'Setiap menit'
  else if (minute.parts.length === 1 && minute.parts[0]?.wildcard) minutePhrase = `Setiap ${minute.parts[0].step} menit`
  else if (isSingleValues(minute)) minutePhrase = `Pada menit ke-${joinList(minute.values.map(String))}`
  else minutePhrase = `Pada menit ${describeParts(minute)}`

  if (hour.wildcard) return minutePhrase
  if (isSingleValues(hour)) return `${minutePhrase}, pada jam ${joinList(hour.values.map((h) => `${pad(h)}:00`))}`
  const hourPart = hour.parts.length === 1 ? hour.parts[0] : undefined
  if (hourPart && !hourPart.wildcard && hourPart.step === 1) {
    return `${minutePhrase}, antara pukul ${pad(hourPart.start)}:00 dan ${pad(hourPart.end)}:59`
  }
  return `${minutePhrase}, jam: ${describeParts(hour)}`
}

export function describeCron({ fields }: ParsedCron): string {
  const segments = [describeTime(fields.minute, fields.hour)]
  const { dayOfMonth, month, dayOfWeek } = fields

  const datePhrase = dayOfMonth.wildcard ? '' : isSingleValues(dayOfMonth)
    ? `tanggal ${joinList(dayOfMonth.values.map(String))}`
    : `tanggal ${describeParts(dayOfMonth)}`
  const dayPhrase = dayOfWeek.wildcard ? '' : `hari ${describeParts(dayOfWeek)}`

  if (datePhrase && dayPhrase) segments.push(`pada ${datePhrase} atau ${dayPhrase}`)
  else if (datePhrase || dayPhrase) segments.push(`pada ${datePhrase || dayPhrase}`)

  if (!month.wildcard) segments.push(`di bulan ${describeParts(month)}`)
  return `${segments.join(', ')}.`
}

function matchesDay(fields: ParsedCron['fields'], date: Date): boolean {
  const domMatch = fields.dayOfMonth.values.includes(date.getDate())
  const dowMatch = fields.dayOfWeek.values.includes(date.getDay())
  if (fields.dayOfMonth.wildcard && fields.dayOfWeek.wildcard) return true
  if (fields.dayOfMonth.wildcard) return dowMatch
  if (fields.dayOfWeek.wildcard) return domMatch
  return domMatch || dowMatch
}

export function getNextRuns({ fields }: ParsedCron, from: Date, count: number): Date[] {
  const runs: Date[] = []
  const cursor = new Date(from)
  cursor.setSeconds(0, 0)
  cursor.setMinutes(cursor.getMinutes() + 1)
  const limit = new Date(from)
  limit.setFullYear(limit.getFullYear() + SEARCH_YEARS)

  while (runs.length < count && cursor <= limit) {
    if (!fields.month.values.includes(cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }
    if (!matchesDay(fields, cursor)) {
      cursor.setDate(cursor.getDate() + 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }
    if (!fields.hour.values.includes(cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0)
      continue
    }
    if (!fields.minute.values.includes(cursor.getMinutes())) {
      cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
      continue
    }
    runs.push(new Date(cursor))
    cursor.setMinutes(cursor.getMinutes() + 1, 0, 0)
  }
  return runs
}

export function describeFieldValues(field: CronField): string {
  if (field.wildcard) return 'Semua'
  return field.values.map((value) => formatFieldValue(field.id, value).replace(/:00$/, '')).join(', ')
}
