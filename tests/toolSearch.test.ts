import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { searchTools } from '@/lib/toolSearch'
import type { ToolMeta } from '@/types/tool'

const SAMPLE_TOOLS: readonly ToolMeta[] = [
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Format, minify, and validate JSON data.',
    category: 'developer',
    tags: ['json', 'prettify', 'beautify'],
    icon: 'bi-filetype-json',
    offline: true,
    externalApi: null,
    status: 'stable',
  },
  {
    slug: 'csv-json',
    name: 'CSV to JSON',
    description: 'Convert CSV spreadsheets to JSON and back.',
    category: 'converter',
    tags: ['csv', 'json', 'table'],
    icon: 'bi-filetype-csv',
    offline: true,
    externalApi: null,
    status: 'stable',
  },
  {
    slug: 'base64',
    name: 'Base64 Encoder / Decoder',
    description: 'Encode or decode UTF-8 text using Base64.',
    category: 'converter',
    tags: ['base64', 'encode', 'decode'],
    icon: 'bi-file-earmark-code',
    offline: true,
    externalApi: null,
    status: 'stable',
  },
]

describe('toolSearch', () => {
  it('matches multi-word queries across fields', () => {
    const results = searchTools(SAMPLE_TOOLS, 'json format')
    assert.deepEqual(
      results.map((t) => t.slug),
      ['json-formatter'],
    )
  })

  it('matches compact queries with spaces like "base 64"', () => {
    const results = searchTools(SAMPLE_TOOLS, 'base 64')
    assert.equal(results[0]?.slug, 'base64')
  })

  it('ranks direct name matches above tag or secondary matches', () => {
    const results = searchTools(SAMPLE_TOOLS, 'json')
    assert.equal(results[0]?.slug, 'json-formatter')
    assert.equal(results.length, 2)
  })

  it('matches by category display name when resolver is provided', () => {
    const results = searchTools(SAMPLE_TOOLS, 'converters', {
      getCategoryName: (id) => (id === 'converter' ? 'Converters' : 'Developer'),
    })
    assert.deepEqual(
      results.map((t) => t.slug),
      ['base64', 'csv-json'],
    )
  })

  it('returns empty array for empty or non-matching queries', () => {
    assert.deepEqual(searchTools(SAMPLE_TOOLS, '   '), [])
    assert.deepEqual(searchTools(SAMPLE_TOOLS, 'nonexistent-xyz'), [])
  })
})
