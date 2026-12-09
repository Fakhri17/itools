export interface FaviconFrame {
  size: number
  pngBytes: Uint8Array
}

export interface FaviconVariant {
  size: number
  filename: string
  purpose: string
  blob: Blob
  url: string
  icoBlob: Blob | null
  icoUrl: string | null
  icoFilename: string | null
}

export interface FaviconGeneratorOptions {
  paddingPercent: number
  borderRadiusPercent: number
  transparentBackground: boolean
  backgroundColor: string
}

export interface FaviconPackResult {
  icoBlob: Blob
  icoUrl: string
  variants: FaviconVariant[]
  htmlSnippet: string
}

export const FAVICON_SPECS = [
  { size: 16, filename: 'favicon-16x16.png', purpose: 'Browser tab (standard)' },
  { size: 32, filename: 'favicon-32x32.png', purpose: 'Browser tab (HiDPI)' },
  { size: 48, filename: 'favicon-48x48.png', purpose: 'Shortcuts & Windows' },
  { size: 180, filename: 'apple-touch-icon.png', purpose: 'iOS Home Screen' },
  { size: 192, filename: 'android-chrome-192x192.png', purpose: 'Android / PWA icon' },
  { size: 512, filename: 'android-chrome-512x512.png', purpose: 'PWA splash & maskable' },
] as const

const ICO_SIZES = new Set([16, 32, 48])

export function buildIcoFromPngFrames(frames: readonly FaviconFrame[]): Uint8Array<ArrayBuffer> {
  if (frames.length === 0) {
    throw new Error('At least one PNG frame is required to build an ICO file.')
  }

  const headerSize = 6
  const entrySize = 16
  const tableSize = headerSize + frames.length * entrySize
  const totalBytes =
    tableSize + frames.reduce((sum, frame) => sum + frame.pngBytes.byteLength, 0)

  const buffer = new ArrayBuffer(totalBytes)
  const view = new DataView(buffer)
  const output = new Uint8Array(buffer)

  view.setUint16(0, 0, true)
  view.setUint16(2, 1, true)
  view.setUint16(4, frames.length, true)

  let dataOffset = tableSize
  frames.forEach((frame, index) => {
    const entryOffset = headerSize + index * entrySize
    const dim = frame.size >= 256 ? 0 : frame.size
    view.setUint8(entryOffset, dim)
    view.setUint8(entryOffset + 1, dim)
    view.setUint8(entryOffset + 2, 0)
    view.setUint8(entryOffset + 3, 0)
    view.setUint16(entryOffset + 4, 1, true)
    view.setUint16(entryOffset + 6, 32, true)
    view.setUint32(entryOffset + 8, frame.pngBytes.byteLength, true)
    view.setUint32(entryOffset + 12, dataOffset, true)

    output.set(frame.pngBytes, dataOffset)
    dataOffset += frame.pngBytes.byteLength
  })

  return output
}

export function buildFaviconHtmlSnippet(): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48" />',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
  ].join('\n')
}

function drawRoundedClipPath(
  ctx: CanvasRenderingContext2D,
  size: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(size / 2, radius))
  ctx.beginPath()
  ctx.moveTo(r, 0)
  ctx.lineTo(size - r, 0)
  ctx.quadraticCurveTo(size, 0, size, r)
  ctx.lineTo(size, size - r)
  ctx.quadraticCurveTo(size, size, size - r, size)
  ctx.lineTo(r, size)
  ctx.quadraticCurveTo(0, size, 0, size - r)
  ctx.lineTo(0, r)
  ctx.quadraticCurveTo(0, 0, r, 0)
  ctx.closePath()
}

async function renderSizedPng(
  image: HTMLImageElement,
  size: number,
  options: FaviconGeneratorOptions,
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is not available.')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const radius = (size * options.borderRadiusPercent) / 100
  if (radius > 0) {
    drawRoundedClipPath(ctx, size, radius)
    ctx.clip()
  }

  if (!options.transparentBackground) {
    ctx.fillStyle = options.backgroundColor
    ctx.fillRect(0, 0, size, size)
  }

  const padding = (size * options.paddingPercent) / 100
  const innerSize = Math.max(1, size - padding * 2)
  const scale = Math.min(innerSize / image.naturalWidth, innerSize / image.naturalHeight)
  const drawW = image.naturalWidth * scale
  const drawH = image.naturalHeight * scale
  const offsetX = (size - drawW) / 2
  const offsetY = (size - drawH) / 2

  ctx.drawImage(image, offsetX, offsetY, drawW, drawH)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error(`Failed to render ${size}x${size} PNG.`))
    }, 'image/png')
  })
}

export async function generateFaviconPack(
  image: HTMLImageElement,
  options: FaviconGeneratorOptions,
): Promise<FaviconPackResult> {
  const variants: FaviconVariant[] = []
  const icoFrames: FaviconFrame[] = []

  for (const spec of FAVICON_SPECS) {
    const blob = await renderSizedPng(image, spec.size, options)
    let icoBlob: Blob | null = null
    let icoUrl: string | null = null
    let icoFilename: string | null = null

    if (spec.size <= 256) {
      const bytes = new Uint8Array(await blob.arrayBuffer())
      if (ICO_SIZES.has(spec.size)) {
        icoFrames.push({ size: spec.size, pngBytes: bytes })
      }
      const singleIco = buildIcoFromPngFrames([{ size: spec.size, pngBytes: bytes }])
      icoBlob = new Blob([singleIco], { type: 'image/x-icon' })
      icoUrl = URL.createObjectURL(icoBlob)
      icoFilename = `favicon-${spec.size}x${spec.size}.ico`
    }

    variants.push({
      size: spec.size,
      filename: spec.filename,
      purpose: spec.purpose,
      blob,
      url: URL.createObjectURL(blob),
      icoBlob,
      icoUrl,
      icoFilename,
    })
  }

  const icoBytes = buildIcoFromPngFrames(icoFrames)
  const icoBlob = new Blob([icoBytes], { type: 'image/x-icon' })

  return {
    icoBlob,
    icoUrl: URL.createObjectURL(icoBlob),
    variants,
    htmlSnippet: buildFaviconHtmlSnippet(),
  }
}
