export type UnitCategoryId = 'length' | 'mass' | 'temperature' | 'area' | 'volume' | 'speed' | 'time'

export interface Unit {
  id: string
  label: string
  name: string
  toBase: (value: number) => number
  fromBase: (value: number) => number
}

export interface UnitCategory {
  id: UnitCategoryId
  name: string
  defaultUnit: string
  minBase: number
  units: readonly Unit[]
  note?: string
}

function linear(id: string, label: string, name: string, factor: number): Unit {
  return { id, label, name, toBase: (value) => value * factor, fromBase: (value) => value / factor }
}

const INCH = 0.0254
const FOOT = 0.3048
const MILE = 1609.344
const US_GALLON = 3.785411784
const HOUR = 3600

export const UNIT_CATEGORIES: readonly UnitCategory[] = [
  {
    id: 'length',
    name: 'Length',
    defaultUnit: 'm',
    minBase: 0,
    units: [
      linear('mm', 'mm', 'Millimeter', 0.001),
      linear('cm', 'cm', 'Centimeter', 0.01),
      linear('dm', 'dm', 'Decimeter', 0.1),
      linear('m', 'm', 'Meter', 1),
      linear('dam', 'dam', 'Decameter', 10),
      linear('hm', 'hm', 'Hectometer', 100),
      linear('km', 'km', 'Kilometer', 1000),
      linear('in', 'in', 'Inch', INCH),
      linear('ft', 'ft', 'Foot', FOOT),
      linear('yd', 'yd', 'Yard', 0.9144),
      linear('mi', 'mi', 'Mile', MILE),
      linear('nmi', 'nmi', 'Nautical mile', 1852),
    ],
  },
  {
    id: 'mass',
    name: 'Weight',
    defaultUnit: 'kg',
    minBase: 0,
    units: [
      linear('mg', 'mg', 'Milligram', 1e-6),
      linear('g', 'g', 'Gram', 0.001),
      linear('ons', 'ons', 'Ons (100 g)', 0.1),
      linear('kg', 'kg', 'Kilogram', 1),
      linear('kuintal', 'kw', 'Kuintal (100 kg)', 100),
      linear('t', 't', 'Tonne', 1000),
      linear('oz', 'oz', 'Ounce', 0.028349523125),
      linear('lb', 'lb', 'Pound', 0.45359237),
    ],
    note: 'Ons and kuintal follow Indonesian usage (1 ons = 100 grams, 1 kuintal = 100 kg). Ons is not the same as an ounce (≈ 28.35 grams).',
  },
  {
    id: 'temperature',
    name: 'Temperature',
    defaultUnit: 'c',
    minBase: -273.15,
    units: [
      { id: 'c', label: '°C', name: 'Celsius', toBase: (value) => value, fromBase: (value) => value },
      {
        id: 'f',
        label: '°F',
        name: 'Fahrenheit',
        toBase: (value) => ((value - 32) * 5) / 9,
        fromBase: (value) => (value * 9) / 5 + 32,
      },
      { id: 'k', label: 'K', name: 'Kelvin', toBase: (value) => value - 273.15, fromBase: (value) => value + 273.15 },
      { id: 'r', label: '°R', name: 'Réaumur', toBase: (value) => (value * 5) / 4, fromBase: (value) => (value * 4) / 5 },
    ],
  },
  {
    id: 'area',
    name: 'Area',
    defaultUnit: 'm2',
    minBase: 0,
    units: [
      linear('mm2', 'mm²', 'Square millimeter', 1e-6),
      linear('cm2', 'cm²', 'Square centimeter', 1e-4),
      linear('m2', 'm²', 'Square meter', 1),
      linear('are', 'a', 'Are', 100),
      linear('ha', 'ha', 'Hectare', 10_000),
      linear('km2', 'km²', 'Square kilometer', 1e6),
      linear('in2', 'in²', 'Square inch', INCH * INCH),
      linear('ft2', 'ft²', 'Square foot', FOOT * FOOT),
      linear('acre', 'ac', 'Acre', 4046.8564224),
      linear('mi2', 'mi²', 'Square mile', MILE * MILE),
    ],
  },
  {
    id: 'volume',
    name: 'Volume',
    defaultUnit: 'l',
    minBase: 0,
    units: [
      linear('ml', 'ml', 'Milliliter', 0.001),
      linear('cm3', 'cm³', 'Cubic centimeter (cc)', 0.001),
      linear('l', 'l', 'Liter', 1),
      linear('dm3', 'dm³', 'Cubic decimeter', 1),
      linear('m3', 'm³', 'Cubic meter', 1000),
      linear('floz', 'fl oz', 'Fluid ounce (US)', US_GALLON / 128),
      linear('cup', 'cup', 'Cup (US)', US_GALLON / 16),
      linear('gal', 'gal', 'Gallon (US)', US_GALLON),
      linear('bbl', 'bbl', 'Oil barrel', US_GALLON * 42),
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    defaultUnit: 'kmh',
    minBase: 0,
    units: [
      linear('ms', 'm/s', 'Meter per second', 1),
      linear('kmh', 'km/h', 'Kilometer per hour', 1000 / HOUR),
      linear('mph', 'mph', 'Mile per hour', MILE / HOUR),
      linear('fts', 'ft/s', 'Foot per second', FOOT),
      linear('kn', 'knot', 'Knot', 1852 / HOUR),
    ],
  },
  {
    id: 'time',
    name: 'Time',
    defaultUnit: 'h',
    minBase: 0,
    units: [
      linear('ms', 'ms', 'Millisecond', 0.001),
      linear('s', 's', 'Second', 1),
      linear('min', 'min', 'Minute', 60),
      linear('h', 'h', 'Hour', HOUR),
      linear('d', 'd', 'Day', HOUR * 24),
      linear('wk', 'wk', 'Week', HOUR * 24 * 7),
      linear('yr', 'yr', 'Year (365 days)', HOUR * 24 * 365),
    ],
    note: 'A year is counted as 365 days, ignoring leap years.',
  },
]

const categoryMap = new Map(UNIT_CATEGORIES.map((category) => [category.id, category]))

export function getUnitCategory(id: UnitCategoryId): UnitCategory | undefined {
  return categoryMap.get(id)
}

export function convertUnit(value: number, category: UnitCategory, fromId: string, toId: string): number {
  const from = category.units.find((unit) => unit.id === fromId)
  const to = category.units.find((unit) => unit.id === toId)
  if (!from || !to) throw new Error('Unknown unit.')
  if (from.id === to.id) return value
  return to.fromBase(from.toBase(value))
}

export function isBelowMinimum(value: number, category: UnitCategory, unitId: string): boolean {
  const unit = category.units.find((item) => item.id === unitId)
  if (!unit) return false
  return unit.toBase(value) < category.minBase - 1e-9
}
