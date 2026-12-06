import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { base64UrlToBytes, decodeBase64, decodeBase64Url, encodeBase64 } from '@/lib/base64'

describe('base64', () => {
  it('round-trips ASCII, UTF-8, and emoji strings', () => {
    const samples = ['', 'hello world', 'Halo Indonesia 🇮🇩 — café 日本語']
    for (const sample of samples) {
      assert.equal(decodeBase64(encodeBase64(sample)), sample)
    }
  })

  it('ignores whitespace when decoding Base64', () => {
    assert.equal(decodeBase64('  SGVs\nbG8g\tV29ybGQ= '), 'Hello World')
  })

  it('decodes Base64URL without padding', () => {
    const encoded = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'
    assert.equal(decodeBase64Url(encoded), '{"alg":"HS256","typ":"JWT"}')
    assert.ok(base64UrlToBytes('AQ-_').length === 3)
  })

  it('throws clear errors on invalid Base64 and non-UTF8 bytes', () => {
    assert.throws(() => decodeBase64('@@@not-base64@@@'), /valid Base64/i)
    assert.throws(() => decodeBase64('/+8='), /valid UTF-8/i)
    assert.throws(() => base64UrlToBytes('a'), /valid Base64URL/i)
  })
})
