import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildHighlightSegments, runRegexTask } from '@/lib/regexTester'
import { slugify, slugifyLines } from '@/lib/slug'
import { convertUnit, getUnitCategory, isBelowMinimum } from '@/lib/unitConverter'

describe('slug', () => {
  it('transliterates diacritics, special letters, ampersands, and truncates on word boundaries', () => {
    assert.equal(
      slugify('Café & Straße — Über Øresund!', { separator: '-', lowercase: true, maxLength: null }),
      'cafe-and-strasse-uber-oresund',
    )
    assert.equal(
      slugify('Hello beautiful world today', { separator: '-', lowercase: true, maxLength: 18 }),
      'hello-beautiful',
    )
    assert.equal(
      slugifyLines('First Line\nSecond Line', { separator: '_', lowercase: true, maxLength: null }),
      'first_line\nsecond_line',
    )
  })
})

describe('regexTester', () => {
  it('extracts numbered and named groups, performs replacement, and builds highlight segments', () => {
    const result = runRegexTask({
      pattern: '(?<word>[a-z]+)-(\\d+)',
      flags: 'g',
      text: 'item-12 and box-34',
      replacement: '[$<word>:#$2]',
    })

    assert.equal(result.ok, true)
    if (result.ok) {
      assert.equal(result.total, 2)
      assert.equal(result.replaced, '[item:#12] and [box:#34]')
      assert.deepEqual(result.matches[0]?.groups, [
        { name: '$1', value: 'item' },
        { name: '$2', value: '12' },
        { name: '<word>', value: 'item' },
      ])

      const segments = buildHighlightSegments('item-12 and box-34', result.matches)
      assert.deepEqual(segments, [
        { text: 'item-12', matchNumber: 1 },
        { text: ' and ', matchNumber: null },
        { text: 'box-34', matchNumber: 2 },
      ])
    }
  })

  it('returns error on invalid regex syntax', () => {
    const result = runRegexTask({ pattern: '[unclosed', flags: 'g', text: 'abc', replacement: null })
    assert.equal(result.ok, false)
  })
})

describe('unitConverter', () => {
  it('converts Indonesian mass units (ons & kuintal) and temperatures accurately', () => {
    const mass = getUnitCategory('mass')
    assert.ok(mass)
    assert.ok(Math.abs(convertUnit(1, mass, 'kg', 'ons') - 10) < 1e-9)
    assert.ok(Math.abs(convertUnit(1, mass, 'kuintal', 'kg') - 100) < 1e-9)

    const temp = getUnitCategory('temperature')
    assert.ok(temp)
    assert.ok(Math.abs(convertUnit(100, temp, 'c', 'f') - 212) < 1e-9)
    assert.ok(Math.abs(convertUnit(0, temp, 'c', 'k') - 273.15) < 1e-9)
    assert.equal(isBelowMinimum(-274, temp, 'c'), true)
    assert.equal(isBelowMinimum(-273.15, temp, 'c'), false)
  })
})
