export type OutputFormat = 'image/jpeg' | 'image/webp' | 'image/png'

export interface OutputFormatOption {
  value: OutputFormat
  label: string
  lossy: boolean
}

export const OUTPUT_FORMATS: readonly OutputFormatOption[] = [
  { value: 'image/jpeg', label: 'JPEG', lossy: true },
  { value: 'image/webp', label: 'WebP', lossy: true },
  { value: 'image/png', label: 'PNG', lossy: false },
]

export const ACCEPTED_INPUT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
] as const

export const MAX_INPUT_BYTES = 50 * 1024 * 1024
export const MAX_OUTPUT_PIXELS = 40_000_000

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/png': 'png',
}

export interface EncodeOptions {
  format: OutputFormat
  quality: number
}

export interface CompressOptions extends EncodeOptions {
  maxWidth: number | null
  maxHeight: number | null
}

export interface CompressRequest {
  file: Blob
  options: CompressOptions
}

export interface CompressResult {
  blob: Blob
  width: number
  height: number
  sourceWidth: number
  sourceHeight: number
}

export interface Size {
  width: number
  height: number
}

export function validateInputFile(file: File): string | null {
  if (!(ACCEPTED_INPUT_TYPES as readonly string[]).includes(file.type)) {
    return 'Format file tidak didukung. Gunakan JPEG, PNG, WebP, GIF, BMP, atau AVIF.'
  }
  if (file.size > MAX_INPUT_BYTES) {
    return 'Ukuran file melebihi batas 50 MB.'
  }
  return null
}

export function fitWithin(source: Size, maxWidth: number | null, maxHeight: number | null): Size {
  const scale = Math.min(
    1,
    maxWidth ? maxWidth / source.width : 1,
    maxHeight ? maxHeight / source.height : 1,
  )
  return {
    width: Math.max(1, Math.round(source.width * scale)),
    height: Math.max(1, Math.round(source.height * scale)),
  }
}

export function getExtension(mimeType: string): string {
  return EXTENSIONS[mimeType] ?? 'png'
}

export function buildOutputName(originalName: string, mimeType: string, suffix = 'min'): string {
  const base = originalName.replace(/\.[^.]+$/, '') || 'gambar'
  return `${base}-${suffix}.${getExtension(mimeType)}`
}

export function canEncodeOffscreen(): boolean {
  return (
    typeof OffscreenCanvas !== 'undefined' &&
    typeof OffscreenCanvas.prototype.convertToBlob === 'function'
  )
}

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function drawBitmap(context: Context2D | null, bitmap: ImageBitmap, size: Size, format: OutputFormat): void {
  if (!context) throw new Error('Browser tidak dapat membuat canvas untuk memproses gambar.')
  if (format === 'image/jpeg') {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, size.width, size.height)
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, size.width, size.height)
}

async function encodeOffscreen(bitmap: ImageBitmap, size: Size, options: EncodeOptions): Promise<Blob> {
  const canvas = new OffscreenCanvas(size.width, size.height)
  drawBitmap(canvas.getContext('2d'), bitmap, size, options.format)
  return canvas.convertToBlob({ type: options.format, quality: options.quality })
}

function encodeWithElement(bitmap: ImageBitmap, size: Size, options: EncodeOptions): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  drawBitmap(canvas.getContext('2d'), bitmap, size, options.format)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Gagal menyimpan hasil gambar.'))),
      options.format,
      options.quality,
    )
  })
}

export async function renderImage(
  file: Blob,
  resolveTarget: (source: Size) => Size,
  options: EncodeOptions,
): Promise<CompressResult> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Gambar tidak dapat dibaca. File mungkin rusak atau formatnya tidak didukung browser ini.')
  }

  try {
    const source: Size = { width: bitmap.width, height: bitmap.height }
    const target = resolveTarget(source)

    const blob = canEncodeOffscreen()
      ? await encodeOffscreen(bitmap, target, options)
      : await encodeWithElement(bitmap, target, options)

    return {
      blob,
      width: target.width,
      height: target.height,
      sourceWidth: source.width,
      sourceHeight: source.height,
    }
  } finally {
    bitmap.close()
  }
}

export function compressImage({ file, options }: CompressRequest): Promise<CompressResult> {
  return renderImage(
    file,
    (source) => {
      const target = fitWithin(source, options.maxWidth, options.maxHeight)
      if (target.width * target.height > MAX_OUTPUT_PIXELS) {
        throw new Error('Dimensi hasil terlalu besar. Isi lebar atau tinggi maksimum agar gambar diperkecil.')
      }
      return target
    },
    options,
  )
}
