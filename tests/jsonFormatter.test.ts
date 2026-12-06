import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatJson, minifyJson, runJsonTask, validateJson } from '@/lib/jsonFormatter'

describe('jsonFormatter', () => {
  it('formats and minifies valid JSON', () => {
    const formatted = formatJson('{"b":1,"a":[2,3]}', 2)
    assert.equal(formatted.ok, true)
    if (formatted.ok) {
      assert.equal(formatted.value, '{\n  "b": 1,\n  "a": [\n    2,\n    3\n  ]\n}')
    }

    const minified = minifyJson('{\n  "b": 1,\n  "a": [2, 3]\n}')
    assert.equal(minified.ok, true)
    if (minified.ok) {
      assert.equal(minified.value, '{"b":1,"a":[2,3]}')
    }
  })

  it('sorts object keys recursively while keeping array order intact', () => {
    const input = '{"z":1,"a":{"d":4,"c":3},"arr":[{"b":2,"a":1},3,1]}'
    const result = formatJson(input, 2, true)
    assert.equal(result.ok, true)
    if (result.ok) {
      assert.deepEqual(Object.keys(JSON.parse(result.value) as Record<string, unknown>), ['a', 'arr', 'z'])
      assert.equal(
        result.value,
        JSON.stringify({ a: { c: 3, d: 4 }, arr: [{ a: 1, b: 2 }, 3, 1], z: 1 }, null, 2),
      )
    }

    const taskMinified = runJsonTask({ action: 'minify', input, indent: 2, sortKeys: true })
    assert.equal(taskMinified.ok, true)
    if (taskMinified.ok) {
      assert.equal(taskMinified.value, '{"a":{"c":3,"d":4},"arr":[{"a":1,"b":2},3,1],"z":1}')
    }
  })

  it('rejects empty and malformed JSON with error details', () => {
    const empty = validateJson('   ')
    assert.equal(empty.ok, false)

    const broken = validateJson('{\n  "a": 1,\n}')
    assert.equal(broken.ok, false)
    if (!broken.ok) {
      assert.ok(broken.error.message.length > 0)
    }
  })
})
