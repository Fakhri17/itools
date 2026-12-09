export interface ExifTagEntry {
  group: 'Camera' | 'Capture' | 'Image' | 'GPS'
  label: string
  value: string
}

export interface ExifGps {
  latitude: number
  longitude: number
  altitude: number | null
}

export interface ExifParseResult {
  isJpeg: boolean
  hasExif: boolean
  entries: ExifTagEntry[]
  gps: ExifGps | null
}

const ORIENTATION_LABELS: Record<number, string> = {
  1: 'Normal (0°)',
  2: 'Flipped horizontally',
  3: 'Rotated 180°',
  4: 'Flipped vertically',
  5: 'Transposed',
  6: 'Rotated 90° CW',
  7: 'Transverse',
  8: 'Rotated 90° CCW',
}

const TYPE_SIZES: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  7: 1,
  9: 4,
  10: 8,
}

function readAscii(view: DataView, offset: number, length: number): string {
  const end = Math.min(view.byteLength, offset + length)
  let out = ''
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i)
    if (code === 0) break
    out += String.fromCharCode(code)
  }
  return out.trim()
}

function readTagValue(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  littleEndian: boolean,
): unknown {
  if (entryOffset + 12 > view.byteLength) return null
  const type = view.getUint16(entryOffset + 2, littleEndian)
  const count = view.getUint32(entryOffset + 4, littleEndian)
  const unitSize = TYPE_SIZES[type]
  if (!unitSize || count === 0) return null

  const totalBytes = unitSize * count
  const valueOffset =
    totalBytes <= 4
      ? entryOffset + 8
      : tiffStart + view.getUint32(entryOffset + 8, littleEndian)

  if (valueOffset < 0 || valueOffset + totalBytes > view.byteLength) return null

  if (type === 2) {
    return readAscii(view, valueOffset, count)
  }

  if (type === 1) {
    if (count === 1) return view.getUint8(valueOffset)
    const list: number[] = []
    for (let i = 0; i < count; i++) list.push(view.getUint8(valueOffset + i))
    return list
  }

  if (type === 3) {
    if (count === 1) return view.getUint16(valueOffset, littleEndian)
    const list: number[] = []
    for (let i = 0; i < count; i++) list.push(view.getUint16(valueOffset + i * 2, littleEndian))
    return list
  }

  if (type === 4) {
    if (count === 1) return view.getUint32(valueOffset, littleEndian)
    const list: number[] = []
    for (let i = 0; i < count; i++) list.push(view.getUint32(valueOffset + i * 4, littleEndian))
    return list
  }

  if (type === 5 || type === 10) {
    const signed = type === 10
    const readRational = (pos: number): number | null => {
      const num = signed ? view.getInt32(pos, littleEndian) : view.getUint32(pos, littleEndian)
      const den = signed ? view.getInt32(pos + 4, littleEndian) : view.getUint32(pos + 4, littleEndian)
      return den === 0 ? null : num / den
    }
    if (count === 1) return readRational(valueOffset)
    const list: number[] = []
    for (let i = 0; i < count; i++) {
      const val = readRational(valueOffset + i * 8)
      if (val !== null) list.push(val)
    }
    return list
  }

  if (type === 9) {
    if (count === 1) return view.getInt32(valueOffset, littleEndian)
    const list: number[] = []
    for (let i = 0; i < count; i++) list.push(view.getInt32(valueOffset + i * 4, littleEndian))
    return list
  }

  return null
}

function readIfd(
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  littleEndian: boolean,
): Map<number, unknown> {
  const tags = new Map<number, unknown>()
  const start = tiffStart + ifdOffset
  if (start < tiffStart || start + 2 > view.byteLength) return tags

  const count = view.getUint16(start, littleEndian)
  for (let i = 0; i < count; i++) {
    const entryOffset = start + 2 + i * 12
    if (entryOffset + 12 > view.byteLength) break
    const tagId = view.getUint16(entryOffset, littleEndian)
    const value = readTagValue(view, tiffStart, entryOffset, littleEndian)
    if (value !== null && value !== '') {
      tags.set(tagId, value)
    }
  }
  return tags
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (Array.isArray(value) && typeof value[0] === 'number' && Number.isFinite(value[0])) {
    return value[0]
  }
  return null
}

function formatExposure(seconds: number): string {
  if (seconds <= 0) return '0s'
  if (seconds >= 1) return `${Number(seconds.toFixed(2))}s`
  const denom = Math.round(1 / seconds)
  return `1/${denom}s`
}

function dmsToDecimal(dms: unknown, ref: string): number | null {
  if (!Array.isArray(dms) || dms.length < 3) return null
  const [deg, min, sec] = dms
  if (typeof deg !== 'number' || typeof min !== 'number' || typeof sec !== 'number') return null
  let decimal = deg + min / 60 + sec / 3600
  if (ref === 'S' || ref === 'W') decimal = -decimal
  return Number.isFinite(decimal) ? decimal : null
}

export function extractExifMetadata(buffer: ArrayBuffer): ExifParseResult {
  const view = new DataView(buffer)
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) {
    return { isJpeg: false, hasExif: false, entries: [], gps: null }
  }

  let offset = 2
  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break
    const marker = view.getUint8(offset + 1)
    if (marker === 0xda || marker === 0xd9) break

    const segmentLength = view.getUint16(offset + 2, false)
    if (segmentLength < 2 || offset + 2 + segmentLength > view.byteLength) break

    if (marker === 0xe1 && segmentLength >= 16) {
      const header = readAscii(view, offset + 4, 6)
      if (header === 'Exif') {
        const tiffStart = offset + 10
        const byteOrder = view.getUint16(tiffStart, false)
        const littleEndian = byteOrder === 0x4949
        if (!littleEndian && byteOrder !== 0x4d4d) {
          return { isJpeg: true, hasExif: false, entries: [], gps: null }
        }
        if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) {
          return { isJpeg: true, hasExif: false, entries: [], gps: null }
        }

        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian)
        const ifd0 = readIfd(view, tiffStart, firstIfdOffset, littleEndian)
        const exifPointer = asNumber(ifd0.get(0x8769))
        const gpsPointer = asNumber(ifd0.get(0x8825))
        const exifIfd = exifPointer !== null ? readIfd(view, tiffStart, exifPointer, littleEndian) : new Map<number, unknown>()
        const gpsIfd = gpsPointer !== null ? readIfd(view, tiffStart, gpsPointer, littleEndian) : new Map<number, unknown>()

        const entries: ExifTagEntry[] = []
        const push = (group: ExifTagEntry['group'], label: string, value: string): void => {
          if (value) entries.push({ group, label, value })
        }

        push('Camera', 'Make', asString(ifd0.get(0x010f)))
        push('Camera', 'Model', asString(ifd0.get(0x0110)))
        push('Camera', 'Lens make', asString(exifIfd.get(0xa433)))
        push('Camera', 'Lens model', asString(exifIfd.get(0xa434)))
        push('Camera', 'Software', asString(ifd0.get(0x0131)))

        push('Capture', 'Date taken', asString(exifIfd.get(0x9003)) || asString(ifd0.get(0x0132)))
        const exposure = asNumber(exifIfd.get(0x829a))
        if (exposure !== null) push('Capture', 'Exposure time', formatExposure(exposure))
        const fNumber = asNumber(exifIfd.get(0x829d))
        if (fNumber !== null) push('Capture', 'Aperture', `f/${Number(fNumber.toFixed(1))}`)
        const iso = asNumber(exifIfd.get(0x8827))
        if (iso !== null) push('Capture', 'ISO', String(iso))
        const focal = asNumber(exifIfd.get(0x920a))
        if (focal !== null) push('Capture', 'Focal length', `${Number(focal.toFixed(1))} mm`)
        const focal35 = asNumber(exifIfd.get(0xa405))
        if (focal35 !== null) push('Capture', '35mm equivalent', `${focal35} mm`)

        const orientation = asNumber(ifd0.get(0x0112))
        if (orientation !== null) {
          push('Image', 'Orientation', ORIENTATION_LABELS[orientation] ?? String(orientation))
        }
        const pixelX = asNumber(exifIfd.get(0xa002))
        const pixelY = asNumber(exifIfd.get(0xa003))
        if (pixelX !== null && pixelY !== null) {
          push('Image', 'EXIF dimensions', `${pixelX} × ${pixelY} px`)
        }
        push('Image', 'Artist', asString(ifd0.get(0x013b)))
        push('Image', 'Copyright', asString(ifd0.get(0x8298)))

        let gps: ExifGps | null = null
        const lat = dmsToDecimal(gpsIfd.get(0x0002), asString(gpsIfd.get(0x0001)))
        const lon = dmsToDecimal(gpsIfd.get(0x0004), asString(gpsIfd.get(0x0003)))
        if (lat !== null && lon !== null) {
          const altRaw = asNumber(gpsIfd.get(0x0006))
          const altRef = asNumber(gpsIfd.get(0x0005))
          const altitude = altRaw !== null ? (altRef === 1 ? -altRaw : altRaw) : null
          gps = { latitude: lat, longitude: lon, altitude }
          push('GPS', 'Coordinates', `${lat.toFixed(6)}, ${lon.toFixed(6)}`)
          if (altitude !== null) {
            push('GPS', 'Altitude', `${Number(altitude.toFixed(1))} m`)
          }
        }

        return {
          isJpeg: true,
          hasExif: true,
          entries,
          gps,
        }
      }
    }

    offset += 2 + segmentLength
  }

  return { isJpeg: true, hasExif: false, entries: [], gps: null }
}

const STRIPPABLE_JPEG_MARKERS = new Set([
  0xe1,
  0xe3,
  0xe4,
  0xe5,
  0xe6,
  0xe7,
  0xe8,
  0xe9,
  0xea,
  0xeb,
  0xec,
  0xed,
  0xee,
  0xef,
  0xfe,
])

export function stripJpegMetadata(buffer: ArrayBuffer): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  if (bytes.length < 4 || view.getUint16(0, false) !== 0xffd8) {
    throw new Error('Input is not a valid JPEG file.')
  }

  const keptParts: Uint8Array[] = [bytes.subarray(0, 2)]
  let offset = 2

  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      keptParts.push(bytes.subarray(offset))
      break
    }

    const marker = bytes[offset + 1] ?? 0
    if (marker === 0xda) {
      keptParts.push(bytes.subarray(offset))
      break
    }
    if (marker === 0xd9) {
      keptParts.push(bytes.subarray(offset, offset + 2))
      break
    }

    if (offset + 4 > bytes.length) break
    const segmentLength = view.getUint16(offset + 2, false)
    const nextOffset = offset + 2 + segmentLength
    if (segmentLength < 2 || nextOffset > bytes.length) {
      keptParts.push(bytes.subarray(offset))
      break
    }

    if (!STRIPPABLE_JPEG_MARKERS.has(marker)) {
      keptParts.push(bytes.subarray(offset, nextOffset))
    }
    offset = nextOffset
  }

  const totalLength = keptParts.reduce((sum, part) => sum + part.byteLength, 0)
  const outBuffer = new ArrayBuffer(totalLength)
  const output = new Uint8Array(outBuffer)
  let writeOffset = 0
  for (const part of keptParts) {
    output.set(part, writeOffset)
    writeOffset += part.byteLength
  }
  return output
}
