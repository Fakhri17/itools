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

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_ALIASES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DAY_ALIASES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const FIELD_SPECS: readonly FieldSpec[] = [
  { id: 'minute', label: 'Minute', min: 0, max: 59 },
  { id: 'hour', label: 'Hour', min: 0, max: 23 },
  { id: 'dayOfMonth', label: 'Day of month', min: 1, max: 31 },
  { id: 'month', label: 'Month', min: 1, max: 12, names: MONTH_ALIASES },
  { id: 'dayOfWeek', label: 'Day of week', min: 0, max: 7, names: DAY_ALIASES },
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
    throw new Error(`Value "${raw}" in the ${spec.label.toLowerCase()} field must be ${spec.min}–${spec.max}.`)
  }
  return value
}

function parsePart(raw: string, spec: FieldSpec): CronPart {
  const [range = '', stepText, extra] = raw.split('/')
  if (extra !== undefined || range === '') throw new Error(`Invalid part "${raw}" in the ${spec.label.toLowerCase()} field.`)

  let step = 1
  if (stepText !== undefined) {
    step = /^\d+$/.test(stepText) ? Number(stepText) : 0
    if (step < 1) throw new Error(`Step "/${stepText}" in the ${spec.label.toLowerCase()} field must be a positive number.`)
  }

  if (range === '*') return { start: spec.min, end: spec.max, step, wildcard: true, openEnded: false }

  const [startText = '', endText, rest] = range.split('-')
  if (rest !== undefined) throw new Error(`Invalid range "${range}" in the ${spec.label.toLowerCase()} field.`)

  const start = parseValue(startText, spec)
  if (endText === undefined) {
    const openEnded = stepText !== undefined
    return { start, end: openEnded ? spec.max : start, step, wildcard: false, openEnded }
  }

  const end = parseValue(endText, spec)
  if (end < start) throw new Error(`Range "${range}" in the ${spec.label.toLowerCase()} field is reversed.`)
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
  if (!trimmed) throw new Error('Enter a cron expression.')

  const expanded = MACROS[trimmed.toLowerCase()] ?? trimmed
  if (expanded.startsWith('@')) throw new Error(`Unknown macro "${trimmed}".`)

  const tokens = expanded.split(' ')
  if (tokens.length !== 5) {
    throw new Error(`A cron expression must have 5 fields (minute hour day-of-month month day-of-week), not ${tokens.length}.`)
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

function joinList(items: string[], conjunction = 'and'): string {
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
  minute: 'minute',
  hour: 'hour',
  dayOfMonth: 'day',
  month: 'month',
  dayOfWeek: 'day',
}

function every(step: number, id: CronFieldId): string {
  return step === 1 ? `every ${UNIT[id]}` : `every ${step} ${UNIT[id]}s`
}

function describeParts(field: CronField): string {
  const items = field.parts.map((part) => {
    const format = (value: number): string => formatFieldValue(field.id, value)
    if (part.wildcard) return every(part.step, field.id)
    if (part.start === part.end) return format(part.start)
    if (part.step === 1) return `${format(part.start)} through ${format(part.end)}`
    if (part.openEnded) return `${every(part.step, field.id)} starting at ${format(part.start)}`
    return `${every(part.step, field.id)} from ${format(part.start)} through ${format(part.end)}`
  })
  return joinList(items)
}

function isSingleValues(field: CronField): boolean {
  return field.parts.every((part) => !part.wildcard && part.start === part.end)
}

function withPrefix(prefix: string, phrase: string): string {
  return phrase.startsWith('every ') ? phrase : `${prefix} ${phrase}`
}

function describeTime(minute: CronField, hour: CronField): string {
  if (isSingleValues(minute) && isSingleValues(hour) && minute.values.length * hour.values.length <= 6) {
    const times = hour.values.flatMap((h) => minute.values.map((m) => `${pad(h)}:${pad(m)}`))
    return `At ${joinList(times)}`
  }

  let minutePhrase: string
  if (minute.wildcard) minutePhrase = 'Every minute'
  else if (minute.parts.length === 1 && minute.parts[0]?.wildcard) minutePhrase = `Every ${minute.parts[0].step} minutes`
  else if (isSingleValues(minute)) minutePhrase = `At minute ${joinList(minute.values.map(String))}`
  else {
    const phrase = withPrefix('At minutes', describeParts(minute))
    minutePhrase = phrase.charAt(0).toUpperCase() + phrase.slice(1)
  }

  if (hour.wildcard) return minutePhrase
  if (isSingleValues(hour)) {
    const hourLabel = hour.values.length === 1 ? 'hour' : 'hours'
    return `${minutePhrase}, during ${hourLabel} ${joinList(hour.values.map((h) => `${pad(h)}:00`))}`
  }
  const hourPart = hour.parts.length === 1 ? hour.parts[0] : undefined
  if (hourPart && !hourPart.wildcard && hourPart.step === 1) {
    return `${minutePhrase}, between ${pad(hourPart.start)}:00 and ${pad(hourPart.end)}:59`
  }
  return `${minutePhrase}, ${withPrefix('hours:', describeParts(hour))}`
}

export function describeCron({ fields }: ParsedCron): string {
  const segments = [describeTime(fields.minute, fields.hour)]
  const { dayOfMonth, month, dayOfWeek } = fields

  const datePhrase = dayOfMonth.wildcard ? '' : isSingleValues(dayOfMonth)
    ? `day ${joinList(dayOfMonth.values.map(String))} of the month`
    : `${withPrefix('day', describeParts(dayOfMonth))} of the month`
  const dayPhrase = dayOfWeek.wildcard ? '' : describeParts(dayOfWeek)

  if (datePhrase && dayPhrase) segments.push(`${withPrefix('on', datePhrase)} or ${withPrefix('on', dayPhrase)}`)
  else if (datePhrase || dayPhrase) segments.push(withPrefix('on', datePhrase || dayPhrase))

  if (!month.wildcard) segments.push(withPrefix('in', describeParts(month)))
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
  if (field.wildcard) return 'All'
  return field.values.map((value) => formatFieldValue(field.id, value).replace(/:00$/, '')).join(', ')
}
