import { deflateSync } from 'node:zlib'

type Rgba = readonly [number, number, number, number]

const PAPER: Rgba = [244, 241, 234, 255]
const WHITE: Rgba = [255, 255, 255, 255]
const INK: Rgba = [28, 25, 23, 255]
const ACCENT: Rgba = [217, 88, 38, 255]
const BORDER: Rgba = [214, 211, 209, 255]
const STONE_SOFT: Rgba = [231, 229, 228, 255]
const STONE_MUTED: Rgba = [120, 113, 108, 255]

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ (data[i] ?? 0)) & 0xff]! ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length, false)
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i)
  }
  chunk.set(data, 8)
  const crc = crc32(chunk.subarray(4, 8 + data.length))
  view.setUint32(8 + data.length, crc, false)
  return chunk
}

function encodePng(width: number, height: number, pixels: Uint8Array): Uint8Array {
  const stride = width * 4 + 1
  const raw = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0
    raw.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), y * stride + 1)
  }

  const ihdr = new Uint8Array(13)
  const ihdrView = new DataView(ihdr.buffer)
  ihdrView.setUint32(0, width, false)
  ihdrView.setUint32(4, height, false)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = deflateSync(raw, { level: 9 })
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const chunks = [
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', new Uint8Array(0)),
  ]

  const totalLength = chunks.reduce((sum, part) => sum + part.length, 0)
  const output = new Uint8Array(totalLength)
  let offset = 0
  for (const part of chunks) {
    output.set(part, offset)
    offset += part.length
  }
  return output
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function blendPixel(pixels: Uint8Array, index: number, color: Rgba, coverage: number): void {
  const alpha = clamp01(coverage) * (color[3] / 255)
  if (alpha <= 0) return

  const inv = 1 - alpha
  pixels[index] = Math.round(color[0] * alpha + (pixels[index] ?? 0) * inv)
  pixels[index + 1] = Math.round(color[1] * alpha + (pixels[index + 1] ?? 0) * inv)
  pixels[index + 2] = Math.round(color[2] * alpha + (pixels[index + 2] ?? 0) * inv)
  pixels[index + 3] = Math.round(255 * (alpha + ((pixels[index + 3] ?? 0) / 255) * inv))
}

function sdRoundedRect(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  r: number,
): number {
  const qx = Math.abs(px - cx) - (hw - r)
  const qy = Math.abs(py - cy) - (hh - r)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inside = Math.min(Math.max(qx, qy), 0)
  return outside + inside - r
}

function fillBackground(pixels: Uint8Array, color: Rgba): void {
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = color[0]
    pixels[i + 1] = color[1]
    pixels[i + 2] = color[2]
    pixels[i + 3] = color[3]
  }
}

function drawRoundedRect(
  pixels: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: Rgba,
): void {
  const cx = x + w / 2
  const cy = y + h / 2
  const hw = w / 2
  const hh = h / 2
  const minX = Math.max(0, Math.floor(x - 1))
  const maxX = Math.min(width - 1, Math.ceil(x + w + 1))
  const minY = Math.max(0, Math.floor(y - 1))
  const maxY = Math.min(height - 1, Math.ceil(y + h + 1))

  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const dist = sdRoundedRect(px + 0.5, py + 0.5, cx, cy, hw, hh, r)
      const coverage = clamp01(0.5 - dist)
      if (coverage > 0) {
        blendPixel(pixels, (py * width + px) * 4, color, coverage)
      }
    }
  }
}

function drawCircle(
  pixels: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  r: number,
  color: Rgba,
): void {
  const minX = Math.max(0, Math.floor(cx - r - 1))
  const maxX = Math.min(width - 1, Math.ceil(cx + r + 1))
  const minY = Math.max(0, Math.floor(cy - r - 1))
  const maxY = Math.min(height - 1, Math.ceil(cy + r + 1))

  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const dist = Math.hypot(px + 0.5 - cx, py + 0.5 - cy) - r
      const coverage = clamp01(0.5 - dist)
      if (coverage > 0) {
        blendPixel(pixels, (py * width + px) * 4, color, coverage)
      }
    }
  }
}

function drawRing(
  pixels: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: Rgba,
): void {
  const minX = Math.max(0, Math.floor(cx - outerR - 1))
  const maxX = Math.min(width - 1, Math.ceil(cx + outerR + 1))
  const minY = Math.max(0, Math.floor(cy - outerR - 1))
  const maxY = Math.min(height - 1, Math.ceil(cy + outerR + 1))

  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const r = Math.hypot(px + 0.5 - cx, py + 0.5 - cy)
      const dist = Math.max(r - outerR, innerR - r)
      const coverage = clamp01(0.5 - dist)
      if (coverage > 0) {
        blendPixel(pixels, (py * width + px) * 4, color, coverage)
      }
    }
  }
}

function drawIconMark(
  pixels: Uint8Array,
  canvasWidth: number,
  canvasHeight: number,
  x: number,
  y: number,
  size: number,
  cornerRadius: number,
): void {
  drawRoundedRect(pixels, canvasWidth, canvasHeight, x, y, size, size, cornerRadius, INK)
  drawCircle(
    pixels,
    canvasWidth,
    canvasHeight,
    x + size * 0.5,
    y + size * 0.28125,
    size * 0.086,
    ACCENT,
  )
  drawRoundedRect(
    pixels,
    canvasWidth,
    canvasHeight,
    x + size * 0.42578,
    y + size * 0.42969,
    size * 0.14844,
    size * 0.35938,
    size * 0.04688,
    PAPER,
  )
}

export function renderAppIconPng(size: number, rounded = false): Uint8Array {
  const pixels = new Uint8Array(size * size * 4)
  if (!rounded) {
    fillBackground(pixels, INK)
  }
  drawIconMark(pixels, size, size, 0, 0, size, rounded ? size * 0.1875 : 0)
  return encodePng(size, size, pixels)
}

function drawWordmark(
  pixels: Uint8Array,
  width: number,
  height: number,
  startX: number,
  baseY: number,
  scale: number,
): void {
  const s = scale
  const stroke = 24 * s
  const letterR = Math.max(2, 7 * s)

  const ix = startX
  drawCircle(pixels, width, height, ix + stroke / 2, baseY - 122 * s, 15 * s, ACCENT)
  drawRoundedRect(pixels, width, height, ix, baseY - 92 * s, stroke, 92 * s, letterR, ACCENT)

  const tx = startX + 60 * s
  drawRoundedRect(pixels, width, height, tx + 16 * s, baseY - 124 * s, stroke, 124 * s, letterR, INK)
  drawRoundedRect(pixels, width, height, tx, baseY - 92 * s, 62 * s, 20 * s, Math.max(2, 6 * s), INK)

  const o1x = startX + 180 * s
  drawRing(pixels, width, height, o1x, baseY - 46 * s, 48 * s, 25 * s, INK)

  const o2x = startX + 290 * s
  drawRing(pixels, width, height, o2x, baseY - 46 * s, 48 * s, 25 * s, INK)

  const lx = startX + 362 * s
  drawRoundedRect(pixels, width, height, lx, baseY - 134 * s, stroke, 134 * s, letterR, INK)

  const sx = startX + 416 * s
  const rS = Math.max(2, 10 * s)
  drawRoundedRect(pixels, width, height, sx, baseY - 92 * s, 74 * s, 21 * s, rS, INK)
  drawRoundedRect(pixels, width, height, sx, baseY - 92 * s, 22 * s, 54 * s, rS, INK)
  drawRoundedRect(pixels, width, height, sx, baseY - 56 * s, 74 * s, 21 * s, rS, INK)
  drawRoundedRect(pixels, width, height, sx + 52 * s, baseY - 56 * s, 22 * s, 56 * s, rS, INK)
  drawRoundedRect(pixels, width, height, sx, baseY - 21 * s, 74 * s, 21 * s, rS, INK)
}

function drawToolCard(
  pixels: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  w: number,
  h: number,
  accentIcon: boolean,
): void {
  drawRoundedRect(pixels, width, height, x, y, w, h, 10, BORDER)
  drawRoundedRect(pixels, width, height, x + 1, y + 1, w - 2, h - 2, 9, WHITE)
  drawRoundedRect(
    pixels,
    width,
    height,
    x + 18,
    y + 18,
    38,
    38,
    7,
    accentIcon ? ACCENT : STONE_SOFT,
  )
  drawCircle(
    pixels,
    width,
    height,
    x + 37,
    y + 37,
    7,
    accentIcon ? WHITE : INK,
  )
  drawRoundedRect(pixels, width, height, x + 70, y + 22, Math.round(w * 0.45), 11, 5, INK)
  drawRoundedRect(pixels, width, height, x + 70, y + 43, Math.round(w * 0.62), 8, 4, STONE_MUTED)
  drawRoundedRect(pixels, width, height, x + 70, y + 59, Math.round(w * 0.48), 8, 4, BORDER)
}

export function renderOgImagePng(): Uint8Array {
  const width = 1200
  const height = 630
  const pixels = new Uint8Array(width * height * 4)

  fillBackground(pixels, PAPER)

  drawRoundedRect(pixels, width, height, 0, 0, width, 10, 0, ACCENT)
  drawRoundedRect(pixels, width, height, 56, 56, width - 112, 1, 0, BORDER)
  drawRoundedRect(pixels, width, height, 56, height - 57, width - 112, 1, 0, BORDER)

  drawIconMark(pixels, width, height, 110, 175, 168, 30)
  drawWordmark(pixels, width, height, 336, 308, 1)

  drawRoundedRect(pixels, width, height, 336, 356, 96, 6, 3, ACCENT)
  drawRoundedRect(pixels, width, height, 336, 386, 410, 14, 7, INK)
  drawRoundedRect(pixels, width, height, 336, 416, 290, 12, 6, STONE_MUTED)

  const cardY = 478
  for (let i = 0; i < 4; i++) {
    const cx = 110 + i * 250
    drawRoundedRect(pixels, width, height, cx, cardY, 226, 64, 10, BORDER)
    drawRoundedRect(pixels, width, height, cx + 1, cardY + 1, 224, 62, 9, PAPER)
    drawRoundedRect(pixels, width, height, cx + 18, cardY + 18, 28, 28, 6, i === 0 ? ACCENT : INK)
    drawRoundedRect(pixels, width, height, cx + 60, cardY + 20, 118, 10, 5, INK)
    drawRoundedRect(pixels, width, height, cx + 60, cardY + 38, 84, 8, 4, STONE_MUTED)
  }

  return encodePng(width, height, pixels)
}

export function renderDesktopScreenshotPng(): Uint8Array {
  const width = 1280
  const height = 720
  const pixels = new Uint8Array(width * height * 4)

  fillBackground(pixels, PAPER)

  drawRoundedRect(pixels, width, height, 0, 68, width, 1, 0, BORDER)
  drawWordmark(pixels, width, height, 64, 48, 0.26)
  drawRoundedRect(pixels, width, height, 770, 15, 360, 38, 7, BORDER)
  drawRoundedRect(pixels, width, height, 771, 16, 358, 36, 6, WHITE)
  drawRoundedRect(pixels, width, height, 788, 29, 136, 10, 5, STONE_MUTED)
  drawRoundedRect(pixels, width, height, 1072, 23, 44, 22, 4, STONE_SOFT)
  drawRoundedRect(pixels, width, height, 1144, 15, 56, 38, 7, BORDER)
  drawRoundedRect(pixels, width, height, 1145, 16, 54, 36, 6, PAPER)
  drawCircle(pixels, width, height, 1172, 34, 8, INK)

  drawRoundedRect(pixels, width, height, 64, 112, 2, 260, 1, BORDER)
  drawRoundedRect(pixels, width, height, 64, 112, 3, 28, 1, ACCENT)
  drawRoundedRect(pixels, width, height, 82, 120, 96, 11, 5, INK)
  for (let i = 0; i < 6; i++) {
    const sy = 186 + i * 32
    drawRoundedRect(pixels, width, height, 82, sy, 18, 12, 4, STONE_MUTED)
    drawRoundedRect(pixels, width, height, 108, sy, 86 + (i % 3) * 16, 10, 5, STONE_MUTED)
  }

  const mainX = 290
  drawRoundedRect(pixels, width, height, mainX, 114, 160, 10, 5, ACCENT)
  drawRoundedRect(pixels, width, height, mainX, 144, 520, 28, 8, INK)
  drawRoundedRect(pixels, width, height, mainX, 188, 440, 13, 6, STONE_MUTED)
  drawRoundedRect(pixels, width, height, mainX, 234, 926, 1, 0, BORDER)

  drawRoundedRect(pixels, width, height, mainX, 264, 140, 14, 6, INK)
  drawRoundedRect(pixels, width, height, mainX, 292, 926, 1, 0, BORDER)

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const cx = mainX + col * 314
      const cy = 314 + row * 124
      drawToolCard(pixels, width, height, cx, cy, 298, 104, row === 0 && col === 0)
    }
  }

  return encodePng(width, height, pixels)
}

export function renderMobileScreenshotPng(): Uint8Array {
  const width = 540
  const height = 960
  const pixels = new Uint8Array(width * height * 4)

  fillBackground(pixels, PAPER)

  drawRoundedRect(pixels, width, height, 0, 74, width, 1, 0, BORDER)
  drawRoundedRect(pixels, width, height, 24, 18, 38, 38, 7, BORDER)
  drawRoundedRect(pixels, width, height, 25, 19, 36, 36, 6, PAPER)
  drawRoundedRect(pixels, width, height, 34, 30, 18, 3, 1, INK)
  drawRoundedRect(pixels, width, height, 34, 36, 18, 3, 1, INK)
  drawRoundedRect(pixels, width, height, 34, 42, 18, 3, 1, INK)

  drawWordmark(pixels, width, height, 78, 52, 0.25)

  drawRoundedRect(pixels, width, height, 224, 18, 226, 38, 7, BORDER)
  drawRoundedRect(pixels, width, height, 225, 19, 224, 36, 6, WHITE)
  drawRoundedRect(pixels, width, height, 244, 32, 110, 10, 5, STONE_MUTED)

  drawRoundedRect(pixels, width, height, 464, 18, 52, 38, 7, BORDER)
  drawRoundedRect(pixels, width, height, 465, 19, 50, 36, 6, PAPER)
  drawCircle(pixels, width, height, 490, 37, 8, INK)

  drawRoundedRect(pixels, width, height, 24, 108, 150, 10, 5, ACCENT)
  drawRoundedRect(pixels, width, height, 24, 136, 440, 26, 7, INK)
  drawRoundedRect(pixels, width, height, 24, 174, 340, 26, 7, INK)
  drawRoundedRect(pixels, width, height, 24, 218, 460, 12, 6, STONE_MUTED)
  drawRoundedRect(pixels, width, height, 24, 240, 320, 12, 6, STONE_MUTED)
  drawRoundedRect(pixels, width, height, 24, 278, 492, 1, 0, BORDER)

  drawRoundedRect(pixels, width, height, 24, 308, 140, 14, 6, INK)
  drawRoundedRect(pixels, width, height, 24, 336, 492, 1, 0, BORDER)

  for (let i = 0; i < 5; i++) {
    drawToolCard(pixels, width, height, 24, 358 + i * 116, 492, 98, i === 0)
  }

  return encodePng(width, height, pixels)
}
