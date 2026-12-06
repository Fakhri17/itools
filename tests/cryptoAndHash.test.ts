import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { hashText } from '@/lib/hash'
import { decryptText, encryptText } from '@/lib/textCrypto'

describe('hash and textCrypto', () => {
  it('produces standard SHA digests for known input', async () => {
    const hashes = await hashText('hello')
    assert.equal(hashes['SHA-1'], 'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d')
    assert.equal(
      hashes['SHA-256'],
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    )
    assert.equal(hashes['SHA-384'].length, 96)
    assert.equal(hashes['SHA-512'].length, 128)
  })

  it('encrypts and decrypts UTF-8 text with AES-GCM and rejects wrong password or tampering', async () => {
    const secretMessage = 'Confidential note 🔐 — halo dunia!'
    const encrypted = await encryptText(secretMessage, 'strong-passphrase')
    const decrypted = await decryptText(encrypted, 'strong-passphrase')
    assert.equal(decrypted, secretMessage)

    await assert.rejects(() => decryptText(encrypted, 'wrong-passphrase'), /Wrong password/i)

    const lastChar = encrypted.at(-1) === 'A' ? 'B' : 'A'
    const tampered = `${encrypted.slice(0, -1)}${lastChar}`
    await assert.rejects(() => decryptText(tampered, 'strong-passphrase'), /Wrong password|modified/i)
    await assert.rejects(() => encryptText('hi', ''), /Enter a password/i)
  })
})
