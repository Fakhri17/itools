import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatNumberInput, parseIndonesianNumber, toTerbilang } from '@/lib/terbilang'

describe('terbilang', () => {
  it('spells Indonesian edge cases accurately (seratus, seribu, sebelas, puluhan)', () => {
    const opts = { currency: false, letterCase: 'lower' as const }
    assert.equal(toTerbilang('0', opts), 'nol')
    assert.equal(toTerbilang('-0', opts), 'nol')
    assert.equal(toTerbilang('11', opts), 'sebelas')
    assert.equal(toTerbilang('100', opts), 'seratus')
    assert.equal(toTerbilang('1000', opts), 'seribu')
    assert.equal(toTerbilang('1100', opts), 'seribu seratus')
    assert.equal(toTerbilang('1.250.500', opts), 'satu juta dua ratus lima puluh ribu lima ratus')
  })

  it('handles Rp prefix, negatives, decimals, currency suffix, and casing', () => {
    assert.equal(
      toTerbilang('Rp 15.000,50', { currency: true, letterCase: 'title' }),
      'Lima Belas Ribu Koma Lima Nol Rupiah',
    )
    assert.equal(
      toTerbilang('-42', { currency: false, letterCase: 'sentence' }),
      'Minus empat puluh dua',
    )
    assert.equal(
      toTerbilang('10', { currency: true, letterCase: 'upper' }),
      'SEPULUH RUPIAH',
    )
  })

  it('formats input with Indonesian thousands dots and rejects invalid strings', () => {
    assert.equal(formatNumberInput('1250000,5'), '1.250.000,5')
    assert.throws(() => parseIndonesianNumber(''), /Enter a number/i)
    assert.throws(() => parseIndonesianNumber('12,34,56'), /Only one decimal comma/i)
    assert.throws(() => parseIndonesianNumber('abc'), /Only digits/i)
  })
})
