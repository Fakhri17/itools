export interface RgbColor {
  r: number
  g: number
  b: number
  alpha: number
}

export interface ParsedColor {
  color: RgbColor
  outOfGamut: boolean
}

export interface ColorFormats {
  hex: string
  rgb: string
  hsl: string
  oklch: string
}

export interface ContrastCheck {
  label: string
  minimum: number
  passed: boolean
}

const HEX_PATTERN = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const FUNCTION_PATTERN = /^(rgba?|hsla?|oklch)\((.*)\)$/i
const NUMBER_PATTERN = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg)?$/i
const GAMUT_EPSILON = 0.0005
const OKLCH_CHROMA_PERCENT_BASE = 0.4

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round(value: number, digits: number): string {
  const factor = 10 ** digits
  const rounded = Math.round(value * factor) / factor
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

interface Token {
  value: number
  unit: '' | '%' | 'deg'
}

function parseToken(raw: string): Token {
  if (raw.toLowerCase() === 'none') return { value: 0, unit: '' }
  const match = raw.match(NUMBER_PATTERN)
  if (!match?.[1]) throw new Error(`Nilai "${raw}" tidak valid.`)
  return { value: Number(match[1]), unit: (match[2]?.toLowerCase() ?? '') as Token['unit'] }
}

function parseAlpha(token: Token | undefined): number {
  if (!token) return 1
  return clamp(token.unit === '%' ? token.value / 100 : token.value, 0, 1)
}

function splitArguments(body: string): Token[] {
  const parts = body.trim().split(/\s*\/\s*|\s*,\s*|\s+/).filter(Boolean)
  return parts.map(parseToken)
}

function parseHex(hex: string): RgbColor {
  const digits = hex.length <= 4 ? Array.from(hex, (char) => char + char).join('') : hex
  const channel = (index: number): number => parseInt(digits.slice(index, index + 2), 16) / 255
  return {
    r: channel(0),
    g: channel(2),
    b: channel(4),
    alpha: digits.length === 8 ? channel(6) : 1,
  }
}

function requireArguments(tokens: Token[], name: string): [Token, Token, Token, Token | undefined] {
  const [first, second, third, fourth] = tokens
  if (!first || !second || !third || tokens.length > 4) {
    throw new Error(`Format ${name}() harus berisi 3 nilai, ditambah alpha opsional.`)
  }
  return [first, second, third, fourth]
}

function hueToDegrees(token: Token): number {
  return ((token.value % 360) + 360) % 360
}

export function hslToRgb(hue: number, saturation: number, lightness: number, alpha = 1): RgbColor {
  const s = clamp(saturation, 0, 1)
  const l = clamp(lightness, 0, 1)
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const segment = hue / 60
  const x = chroma * (1 - Math.abs((segment % 2) - 1))
  const [r1, g1, b1] =
    segment < 1 ? [chroma, x, 0]
    : segment < 2 ? [x, chroma, 0]
    : segment < 3 ? [0, chroma, x]
    : segment < 4 ? [0, x, chroma]
    : segment < 5 ? [x, 0, chroma]
    : [chroma, 0, x]
  const m = l - chroma / 2
  return { r: r1 + m, g: g1 + m, b: b1 + m, alpha }
}

function rgbToHsl({ r, g, b }: RgbColor): { h: number; s: number; l: number } {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const delta = max - min
  if (delta === 0) return { h: 0, s: 0, l }

  const s = delta / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === r) h = ((g - b) / delta) % 6
  else if (max === g) h = (b - r) / delta + 2
  else h = (r - g) / delta + 4
  return { h: (h * 60 + 360) % 360, s, l }
}

function toLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function fromLinear(channel: number): number {
  return channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055
}

function rgbToOklch({ r, g, b }: RgbColor): { l: number; c: number; h: number } {
  const lr = toLinear(r)
  const lg = toLinear(g)
  const lb = toLinear(b)

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s

  const chroma = Math.hypot(a, bAxis)
  const hue = chroma < 1e-4 ? 0 : ((Math.atan2(bAxis, a) * 180) / Math.PI + 360) % 360
  return { l: lightness, c: chroma, h: hue }
}

function oklchToRgb(lightness: number, chroma: number, hue: number, alpha: number): ParsedColor {
  const radians = (hue * Math.PI) / 180
  const a = chroma * Math.cos(radians)
  const b = chroma * Math.sin(radians)

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

  const channels = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear)

  const outOfGamut = channels.some((value) => value < -GAMUT_EPSILON || value > 1 + GAMUT_EPSILON)
  const [r = 0, g = 0, bChannel = 0] = channels.map((value) => clamp(value, 0, 1))
  return { color: { r, g, b: bChannel, alpha }, outOfGamut }
}

export function parseColor(input: string): ParsedColor {
  const value = input.trim()
  if (!value) throw new Error('Masukkan kode warna.')

  const hexMatch = value.match(HEX_PATTERN)
  if (hexMatch?.[1]) return { color: parseHex(hexMatch[1].toLowerCase()), outOfGamut: false }

  const functionMatch = value.match(FUNCTION_PATTERN)
  if (!functionMatch?.[1] || functionMatch[2] === undefined) {
    throw new Error('Format warna tidak dikenali. Gunakan HEX, rgb(), hsl(), atau oklch().')
  }

  const name = functionMatch[1].toLowerCase()
  const [first, second, third, fourth] = requireArguments(splitArguments(functionMatch[2]), name)
  const alpha = parseAlpha(fourth)

  if (name === 'rgb' || name === 'rgba') {
    const channel = (token: Token): number =>
      clamp(token.unit === '%' ? token.value / 100 : token.value / 255, 0, 1)
    return { color: { r: channel(first), g: channel(second), b: channel(third), alpha }, outOfGamut: false }
  }

  if (name === 'hsl' || name === 'hsla') {
    return {
      color: hslToRgb(hueToDegrees(first), second.value / 100, third.value / 100, alpha),
      outOfGamut: false,
    }
  }

  const lightness = first.unit === '%' ? first.value / 100 : first.value
  const chroma = second.unit === '%' ? (second.value / 100) * OKLCH_CHROMA_PERCENT_BASE : second.value
  return oklchToRgb(clamp(lightness, 0, 1), Math.max(0, chroma), hueToDegrees(third), alpha)
}

function formatHue(hue: number, digits: number): string {
  const text = round(hue, digits)
  return Number(text) >= 360 ? '0' : text
}

function toByte(channel: number): number {
  return Math.round(clamp(channel, 0, 1) * 255)
}

function alphaSuffix(alpha: number): string {
  return alpha < 1 ? ` / ${round(alpha, 3)}` : ''
}

export function toHex(color: RgbColor, includeAlpha = true): string {
  const channels = [color.r, color.g, color.b]
  if (includeAlpha && color.alpha < 1) channels.push(color.alpha)
  return `#${channels.map((channel) => toByte(channel).toString(16).padStart(2, '0')).join('')}`
}

export function formatColor(color: RgbColor): ColorFormats {
  const hsl = rgbToHsl(color)
  const oklch = rgbToOklch(color)
  const suffix = alphaSuffix(color.alpha)

  return {
    hex: toHex(color),
    rgb: `rgb(${toByte(color.r)} ${toByte(color.g)} ${toByte(color.b)}${suffix})`,
    hsl: `hsl(${formatHue(hsl.h, 1)} ${round(hsl.s * 100, 1)}% ${round(hsl.l * 100, 1)}%${suffix})`,
    oklch: `oklch(${round(oklch.l * 100, 2)}% ${round(oklch.c, 4)} ${formatHue(oklch.h, 2)}${suffix})`,
  }
}

export function relativeLuminance(color: RgbColor): number {
  return 0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b)
}

export function blendOver(foreground: RgbColor, background: RgbColor): RgbColor {
  const { alpha } = foreground
  return {
    r: foreground.r * alpha + background.r * (1 - alpha),
    g: foreground.g * alpha + background.g * (1 - alpha),
    b: foreground.b * alpha + background.b * (1 - alpha),
    alpha: 1,
  }
}

export function contrastRatio(foreground: RgbColor, background: RgbColor): number {
  const opaqueBackground = { ...background, alpha: 1 }
  const first = relativeLuminance(blendOver(foreground, opaqueBackground))
  const second = relativeLuminance(opaqueBackground)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

export function checkContrast(ratio: number): ContrastCheck[] {
  return [
    { label: 'AA teks normal', minimum: 4.5 },
    { label: 'AA teks besar', minimum: 3 },
    { label: 'AAA teks normal', minimum: 7 },
    { label: 'AAA teks besar', minimum: 4.5 },
  ].map((item) => ({ ...item, passed: ratio >= item.minimum }))
}
