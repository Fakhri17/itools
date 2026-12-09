import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { clampCropRect, fitAspectCrop, getRotatedSize } from '@/lib/imageTransform'
import { buildFaviconHtmlSnippet, buildIcoFromPngFrames } from '@/lib/favicon'
import { extractExifMetadata, stripJpegMetadata } from '@/lib/exif'

function buildMinimalExifJpeg(): ArrayBuffer {
  const makeStr = 'TestCam\0'
  const tiffLen = 8 + 2 + 12 + 4 + makeStr.length
  const app1PayloadLen = 6 + tiffLen
  const app1SegmentLen = 2 + app1PayloadLen
  const sosAndData = [0xff, 0xda, 0x00, 0x04, 0x00, 0x00, 0x11, 0x22, 0xff, 0xd9]

  const total = 2 + 2 + app1SegmentLen + sosAndData.length
  const buffer = new ArrayBuffer(total)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  let pos = 0
  view.setUint16(pos, 0xffd8, false)
  pos += 2
  view.setUint16(pos, 0xffe1, false)
  pos += 2
  view.setUint16(pos, app1SegmentLen, false)
  pos += 2

  const exifHeader = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00]
  bytes.set(exifHeader, pos)
  pos += 6

  const tiffStart = pos
  view.setUint16(tiffStart, 0x4949, false)
  view.setUint16(tiffStart + 2, 42, true)
  view.setUint32(tiffStart + 4, 8, true)

  const ifdStart = tiffStart + 8
  view.setUint16(ifdStart, 1, true)
  view.setUint16(ifdStart + 2, 0x010f, true)
  view.setUint16(ifdStart + 4, 2, true)
  view.setUint32(ifdStart + 6, makeStr.length, true)
  const strOffsetInTiff = 8 + 2 + 12 + 4
  view.setUint32(ifdStart + 10, strOffsetInTiff, true)
  view.setUint32(ifdStart + 14, 0, true)

  for (let i = 0; i < makeStr.length; i++) {
    bytes[tiffStart + strOffsetInTiff + i] = makeStr.charCodeAt(i)
  }

  bytes.set(sosAndData, tiffStart + tiffLen)
  return buffer
}

describe('imageTransform', () => {
  it('swaps dimensions on 90/270 rotation and clamps/fits crop rectangles', () => {
    assert.deepEqual(getRotatedSize({ width: 800, height: 600 }, 90), { width: 600, height: 800 })
    assert.deepEqual(getRotatedSize({ width: 800, height: 600 }, 180), { width: 800, height: 600 })

    assert.deepEqual(
      clampCropRect({ x: 900, y: -10, width: 500, height: 400 }, { width: 800, height: 600 }),
      { x: 300, y: 0, width: 500, height: 400 },
    )

    assert.deepEqual(fitAspectCrop({ width: 1000, height: 500 }, 1), {
      x: 250,
      y: 0,
      width: 500,
      height: 500,
    })
  })
})

describe('favicon ICO builder', () => {
  it('builds a valid multi-frame ICO binary header and HTML snippet', () => {
    const fakePng16 = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4])
    const fakePng32 = new Uint8Array([137, 80, 78, 71, 5, 6, 7, 8, 9, 10])
    const ico = buildIcoFromPngFrames([
      { size: 16, pngBytes: fakePng16 },
      { size: 32, pngBytes: fakePng32 },
    ])

    const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength)
    assert.equal(view.getUint16(0, true), 0)
    assert.equal(view.getUint16(2, true), 1)
    assert.equal(view.getUint16(4, true), 2)
    assert.equal(view.getUint8(6), 16)
    assert.equal(view.getUint32(14, true), fakePng16.length)
    assert.equal(view.getUint32(18, true), 6 + 32)
    assert.equal(view.getUint8(22), 32)
    assert.equal(ico.byteLength, 6 + 32 + fakePng16.length + fakePng32.length)
    assert.ok(buildFaviconHtmlSnippet().includes('/favicon.ico'))
  })
})

describe('exif parser and stripper', () => {
  it('extracts EXIF camera tags from JPEG and strips APP1 losslessly', () => {
    const jpeg = buildMinimalExifJpeg()
    const parsed = extractExifMetadata(jpeg)
    assert.equal(parsed.isJpeg, true)
    assert.equal(parsed.hasExif, true)
    assert.equal(parsed.entries.find((e) => e.label === 'Make')?.value, 'TestCam')

    const stripped = stripJpegMetadata(jpeg)
    assert.ok(stripped.byteLength < jpeg.byteLength)
    const afterStrip = extractExifMetadata(stripped.buffer)
    assert.equal(afterStrip.isJpeg, true)
    assert.equal(afterStrip.hasExif, false)
    assert.equal(afterStrip.entries.length, 0)
  })
})
