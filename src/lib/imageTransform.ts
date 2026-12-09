import {
  buildOutputName,
  type OutputFormat,
  type Size,
} from './imageCompress'

export type RotationAngle = 0 | 90 | 180 | 270

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

export interface TransformOptions {
  rotation: RotationAngle
  flipH: boolean
  flipV: boolean
  crop: CropRect
  format: OutputFormat
  quality: number
}

export interface TransformResult {
  blob: Blob
  width: number
  height: number
  downloadName: string
}

export function getRotatedSize(source: Size, rotation: RotationAngle): Size {
  return rotation === 90 || rotation === 270
    ? { width: source.height, height: source.width }
    : { width: source.width, height: source.height }
}

export function clampCropRect(rect: CropRect, bounds: Size): CropRect {
  const maxW = Math.max(1, Math.round(bounds.width))
  const maxH = Math.max(1, Math.round(bounds.height))
  const width = Math.max(1, Math.min(maxW, Math.round(rect.width)))
  const height = Math.max(1, Math.min(maxH, Math.round(rect.height)))
  const x = Math.max(0, Math.min(maxW - width, Math.round(rect.x)))
  const y = Math.max(0, Math.min(maxH - height, Math.round(rect.y)))
  return { x, y, width, height }
}

export function fitAspectCrop(bounds: Size, aspectRatio: number): CropRect {
  const bw = Math.max(1, Math.round(bounds.width))
  const bh = Math.max(1, Math.round(bounds.height))
  if (bw / bh > aspectRatio) {
    const height = bh
    const width = Math.max(1, Math.min(bw, Math.round(height * aspectRatio)))
    return { x: Math.floor((bw - width) / 2), y: 0, width, height }
  }
  const width = bw
  const height = Math.max(1, Math.min(bh, Math.round(width / aspectRatio)))
  return { x: 0, y: Math.floor((bh - height) / 2), width, height }
}

export function loadHtmlImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not decode this image in your browser.'))
    }
    img.src = url
  })
}

export function renderTransformedCanvas(
  image: HTMLImageElement,
  rotation: RotationAngle,
  flipH: boolean,
  flipV: boolean,
): HTMLCanvasElement {
  const rotated = getRotatedSize(
    { width: image.naturalWidth, height: image.naturalHeight },
    rotation,
  )
  const canvas = document.createElement('canvas')
  canvas.width = rotated.width
  canvas.height = rotated.height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is not available.')

  ctx.translate(rotated.width / 2, rotated.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
  return canvas
}

export async function exportCroppedImage(
  transformedCanvas: HTMLCanvasElement,
  originalName: string,
  options: Pick<TransformOptions, 'crop' | 'format' | 'quality'>,
): Promise<TransformResult> {
  const safeCrop = clampCropRect(options.crop, {
    width: transformedCanvas.width,
    height: transformedCanvas.height,
  })

  const outCanvas = document.createElement('canvas')
  outCanvas.width = safeCrop.width
  outCanvas.height = safeCrop.height
  const ctx = outCanvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context is not available.')

  if (options.format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, safeCrop.width, safeCrop.height)
  }

  ctx.drawImage(
    transformedCanvas,
    safeCrop.x,
    safeCrop.y,
    safeCrop.width,
    safeCrop.height,
    0,
    0,
    safeCrop.width,
    safeCrop.height,
  )

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (result) => {
        if (result) resolve(result)
        else reject(new Error('Failed to encode the cropped image.'))
      },
      options.format,
      options.format === 'image/png' ? undefined : options.quality,
    )
  })

  return {
    blob,
    width: safeCrop.width,
    height: safeCrop.height,
    downloadName: buildOutputName(originalName, blob.type, 'cropped'),
  }
}
