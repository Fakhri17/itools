export type TimestampUnit = 'seconds' | 'milliseconds' | 'microseconds' | 'nanoseconds'

export const TIMESTAMP_UNIT_LABELS: Record<TimestampUnit, string> = {
  seconds: 'Seconds',
  milliseconds: 'Milliseconds',
  microseconds: 'Microseconds',
  nanoseconds: 'Nanoseconds',
}

const UNIT_TO_MS: Record<TimestampUnit, number> = {
  seconds: 1000,
  milliseconds: 1,
  microseconds: 1 / 1000,
  nanoseconds: 1 / 1_000_000,
}

const MAX_DATE_MS = 8.64e15

const TIMESTAMP_PATTERN = /^[+-]?\d+(\.\d+)?$/

export interface ParsedTimestamp {
  ms: number
  unit: TimestampUnit
}

export function detectTimestampUnit(input: string): TimestampUnit {
  const integerDigits = input.replace(/^[+-]/, '').split('.')[0]?.length ?? 0
  if (integerDigits <= 11) return 'seconds'
  if (integerDigits <= 14) return 'milliseconds'
  if (integerDigits <= 17) return 'microseconds'
  return 'nanoseconds'
}

export function isValidDateMs(ms: number): boolean {
  return Number.isFinite(ms) && Math.abs(ms) <= MAX_DATE_MS
}

export function parseTimestamp(input: string, unit: TimestampUnit | 'auto'): ParsedTimestamp {
  const cleaned = input.trim().replace(/[\s_]/g, '')
  if (!cleaned) {
    throw new Error('Timestamp is empty.')
  }
  if (!TIMESTAMP_PATTERN.test(cleaned)) {
    throw new Error('Timestamp may only contain digits (negative or decimal values are allowed).')
  }

  const resolvedUnit = unit === 'auto' ? detectTimestampUnit(cleaned) : unit
  const ms = Number(cleaned) * UNIT_TO_MS[resolvedUnit]

  if (!isValidDateMs(ms)) {
    throw new Error('Timestamp is outside the date range supported by the browser.')
  }

  return { ms, unit: resolvedUnit }
}

export type DateTimeZone = 'local' | 'utc'

const DATETIME_LOCAL_PATTERN = /^(\d{4,6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/

export function parseDateTimeLocal(value: string, zone: DateTimeZone): number {
  const match = DATETIME_LOCAL_PATTERN.exec(value.trim())
  if (!match) {
    throw new Error('Invalid date and time format.')
  }

  const [, year, month, day, hour, minute, second = '0', fraction = '0'] = match
  const date = new Date(0)
  // setFullYear avoids the Date constructor mapping years 0–99 to 1900–1999.
  if (zone === 'utc') {
    date.setUTCFullYear(Number(year), Number(month) - 1, Number(day))
    date.setUTCHours(Number(hour), Number(minute), Number(second), Number(fraction.padEnd(3, '0')))
  } else {
    date.setFullYear(Number(year), Number(month) - 1, Number(day))
    date.setHours(Number(hour), Number(minute), Number(second), Number(fraction.padEnd(3, '0')))
  }

  const ms = date.getTime()
  if (!isValidDateMs(ms)) {
    throw new Error('Date is outside the range supported by the browser.')
  }
  return ms
}

export function toDateTimeLocalValue(ms: number, zone: DateTimeZone): string {
  const date = new Date(ms)
  const pad = (value: number, length = 2): string => String(value).padStart(length, '0')

  const year = zone === 'utc' ? date.getUTCFullYear() : date.getFullYear()
  const month = zone === 'utc' ? date.getUTCMonth() : date.getMonth()
  const day = zone === 'utc' ? date.getUTCDate() : date.getDate()
  const hour = zone === 'utc' ? date.getUTCHours() : date.getHours()
  const minute = zone === 'utc' ? date.getUTCMinutes() : date.getMinutes()
  const second = zone === 'utc' ? date.getUTCSeconds() : date.getSeconds()

  return `${pad(year, 4)}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}`
}

const RELATIVE_UNITS: readonly { unit: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unit: 'year', ms: 365 * 24 * 60 * 60 * 1000 },
  { unit: 'month', ms: 30 * 24 * 60 * 60 * 1000 },
  { unit: 'week', ms: 7 * 24 * 60 * 60 * 1000 },
  { unit: 'day', ms: 24 * 60 * 60 * 1000 },
  { unit: 'hour', ms: 60 * 60 * 1000 },
  { unit: 'minute', ms: 60 * 1000 },
  { unit: 'second', ms: 1000 },
]

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatRelativeTime(targetMs: number, nowMs: number): string {
  const diff = targetMs - nowMs
  const absDiff = Math.abs(diff)

  for (const { unit, ms } of RELATIVE_UNITS) {
    if (absDiff >= ms || unit === 'second') {
      return relativeFormatter.format(Math.trunc(diff / ms), unit)
    }
  }
  return relativeFormatter.format(0, 'second')
}

export function formatDateTime(ms: number, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeStyle: 'long',
    timeZone,
  }).format(ms)
}

export function getLocalTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
}
