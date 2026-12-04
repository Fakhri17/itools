import {
  MAX_OUTPUT_PIXELS,
  renderImage,
  type CompressResult,
  type EncodeOptions,
  type Size,
} from './imageCompress'

export type ResizeMode = 'pixels' | 'percent'

export const MAX_RESIZE_DIMENSION = 16384
export const MIN_RESIZE_PERCENT = 1
export const MAX_RESIZE_PERCENT = 400

export interface ResizeOptions extends EncodeOptions {
  mode: ResizeMode
  width: number | null
  height: number | null
  percent: number
  keepAspect: boolean
}

export interface ResizeRequest {
  file: Blob
  options: ResizeOptions
}

function scaleDimension(value: number, scale: number): number {
  return Math.max(1, Math.round(value * scale))
}

export function resolveResizeTarget(source: Size, options: ResizeOptions): Size {
  if (options.mode === 'percent') {
    const scale = options.percent / 100
    return { width: scaleDimension(source.width, scale), height: scaleDimension(source.height, scale) }
  }

  const { width, height, keepAspect } = options
  if (keepAspect) {
    if (width) return { width, height: scaleDimension(source.height, width / source.width) }
    if (height) return { width: scaleDimension(source.width, height / source.height), height }
    return { ...source }
  }

  return { width: width ?? source.width, height: height ?? source.height }
}

export function validateResizeTarget(target: Size): string | null {
  if (target.width > MAX_RESIZE_DIMENSION || target.height > MAX_RESIZE_DIMENSION) {
    return `Output width and height can be at most ${MAX_RESIZE_DIMENSION.toLocaleString('en-US')} px.`
  }
  if (target.width * target.height > MAX_OUTPUT_PIXELS) {
    return 'Output dimensions are too large. Reduce the width, height, or percentage.'
  }
  return null
}

export function resizeImage({ file, options }: ResizeRequest): Promise<CompressResult> {
  return renderImage(
    file,
    (source) => {
      const target = resolveResizeTarget(source, options)
      const error = validateResizeTarget(target)
      if (error) throw new Error(error)
      return target
    },
    options,
  )
}
