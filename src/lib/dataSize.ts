export type DataUnitGroup = 'bit' | 'decimal' | 'binary'

export interface DataUnit {
  id: string
  label: string
  name: string
  group: DataUnitGroup
  bytes: number
}

export const DATA_UNITS: readonly DataUnit[] = [
  { id: 'bit', label: 'bit', name: 'Bit', group: 'bit', bytes: 1 / 8 },
  { id: 'kbit', label: 'Kbit', name: 'Kilobit', group: 'bit', bytes: 1e3 / 8 },
  { id: 'mbit', label: 'Mbit', name: 'Megabit', group: 'bit', bytes: 1e6 / 8 },
  { id: 'gbit', label: 'Gbit', name: 'Gigabit', group: 'bit', bytes: 1e9 / 8 },
  { id: 'b', label: 'B', name: 'Byte', group: 'decimal', bytes: 1 },
  { id: 'kb', label: 'KB', name: 'Kilobyte', group: 'decimal', bytes: 1e3 },
  { id: 'mb', label: 'MB', name: 'Megabyte', group: 'decimal', bytes: 1e6 },
  { id: 'gb', label: 'GB', name: 'Gigabyte', group: 'decimal', bytes: 1e9 },
  { id: 'tb', label: 'TB', name: 'Terabyte', group: 'decimal', bytes: 1e12 },
  { id: 'pb', label: 'PB', name: 'Petabyte', group: 'decimal', bytes: 1e15 },
  { id: 'kib', label: 'KiB', name: 'Kibibyte', group: 'binary', bytes: 2 ** 10 },
  { id: 'mib', label: 'MiB', name: 'Mebibyte', group: 'binary', bytes: 2 ** 20 },
  { id: 'gib', label: 'GiB', name: 'Gibibyte', group: 'binary', bytes: 2 ** 30 },
  { id: 'tib', label: 'TiB', name: 'Tebibyte', group: 'binary', bytes: 2 ** 40 },
  { id: 'pib', label: 'PiB', name: 'Pebibyte', group: 'binary', bytes: 2 ** 50 },
]

const unitMap = new Map(DATA_UNITS.map((unit) => [unit.id, unit]))

export function getDataUnit(id: string): DataUnit | undefined {
  return unitMap.get(id)
}

export function convertDataSize(value: number, fromId: string, toId: string): number {
  const from = unitMap.get(fromId)
  const to = unitMap.get(toId)
  if (!from || !to) throw new Error('Satuan tidak dikenal.')
  return (value * from.bytes) / to.bytes
}

const numberFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 6 })
const preciseFormatter = new Intl.NumberFormat('id-ID', { maximumSignificantDigits: 6 })

export function formatDataValue(value: number): string {
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e21 || abs < 1e-6) return value.toExponential(4).replace('.', ',')
  return abs < 1 ? preciseFormatter.format(value) : numberFormatter.format(value)
}

export function toPlainNumber(value: number): string {
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e21 || abs < 1e-6) return value.toExponential(6)
  return String(Number(value.toPrecision(15)))
}

export function formatReadable(bytes: number, group: 'decimal' | 'binary'): string {
  const units = DATA_UNITS.filter((unit) => unit.group === group || unit.id === 'b')
  let chosen = units[0]
  for (const unit of units) if (Math.abs(bytes) >= unit.bytes) chosen = unit
  if (!chosen) return `${formatDataValue(bytes)} B`
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(bytes / chosen.bytes)} ${chosen.label}`
}
