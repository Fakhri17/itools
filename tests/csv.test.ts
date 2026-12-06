import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { csvToJson, detectDelimiter, jsonToCsv, parseCsv, runCsvTask } from '@/lib/csv'

describe('csv', () => {
  it('auto-detects common delimiters outside quoted values', () => {
    assert.equal(detectDelimiter('a,b,c\n1,2,3'), ',')
    assert.equal(detectDelimiter('a;b;c\n"1,2,3";4;5'), ';')
    assert.equal(detectDelimiter('a\tb\tc\n1\t2\t3'), '\t')
    assert.equal(detectDelimiter('a|b|c\n1|2|3'), '|')
  })

  it('parses quoted fields with escaped quotes, commas, newlines, and BOM', () => {
    const input = '\uFEFFname,note\r\n"Alice","Hello ""world""\nLine 2"\r\nBob,"a, b"'
    assert.deepEqual(parseCsv(input, ','), [
      ['name', 'note'],
      ['Alice', 'Hello "world"\nLine 2'],
      ['Bob', 'a, b'],
    ])
  })

  it('throws on unclosed quoted field', () => {
    assert.throws(() => parseCsv('a,b\n"unclosed,1', ','), /never closed/i)
  })

  it('converts CSV to JSON with type inference and deduplicated headers', () => {
    const result = csvToJson('name,age,active,empty,name\nAlice,30,true,null,Extra', {
      delimiter: 'auto',
      header: true,
      inferTypes: true,
    })
    assert.equal(result.ok, true)
    if (result.ok) {
      assert.deepEqual(JSON.parse(result.output), [
        { name: 'Alice', age: 30, active: true, empty: null, name_2: 'Extra' },
      ])
    }
  })

  it('converts JSON array to escaped CSV and handles errors via runCsvTask', () => {
    const csv = jsonToCsv('[{"a":"hello, world","b":"say \\"hi\\""},{"a":"ok","c":42}]', {
      delimiter: ',',
    })
    assert.equal(csv.ok, true)
    if (csv.ok) {
      assert.equal(csv.output, 'a,b,c\n"hello, world","say ""hi""",\nok,,42')
      assert.equal(csv.rows, 2)
      assert.equal(csv.columns, 3)
    }

    const failed = runCsvTask({
      direction: 'json-to-csv',
      input: '[]',
      options: { delimiter: ',' },
    })
    assert.equal(failed.ok, false)
  })
})
