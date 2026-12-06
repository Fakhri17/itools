import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { bytesToBase64 } from '@/lib/base64'
import { decodeJwt, getTokenValidity, verifyJwtSignature } from '@/lib/jwt'

function toBase64Url(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

async function signHs256(header: Record<string, unknown>, payload: Record<string, unknown>, secret: string): Promise<string> {
  const signingInput = `${toBase64Url(JSON.stringify(header))}.${toBase64Url(JSON.stringify(payload))}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput)))
  const sigBase64Url = bytesToBase64(signature)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  return `${signingInput}.${sigBase64Url}`
}

describe('jwt', () => {
  it('decodes Bearer-prefixed JWTs and checks validity claims', () => {
    const token = `Bearer ${toBase64Url('{"alg":"HS256","typ":"JWT"}')}.${toBase64Url('{"sub":"42","nbf":1000,"exp":2000}')}.sig`
    const decoded = decodeJwt(token)

    assert.equal(decoded.header.alg, 'HS256')
    assert.equal(decoded.payload.sub, '42')

    assert.equal(getTokenValidity(decoded.payload, 500_000).state, 'not-yet-valid')
    assert.equal(getTokenValidity(decoded.payload, 1_500_000).state, 'valid')
    assert.equal(getTokenValidity(decoded.payload, 2_500_000).state, 'expired')
  })

  it('rejects JWE and malformed tokens', () => {
    assert.throws(() => decodeJwt('a.b.c.d.e'), /JWE/i)
    assert.throws(() => decodeJwt('only.two'), /3 dot-separated segments/i)
  })

  it('verifies HS256 signatures via Web Crypto', async () => {
    const token = await signHs256({ alg: 'HS256', typ: 'JWT' }, { sub: 'alice' }, 'my-secret')
    const decoded = decodeJwt(token)

    assert.equal(await verifyJwtSignature(decoded, 'HS256', 'my-secret', 'utf8'), true)
    assert.equal(await verifyJwtSignature(decoded, 'HS256', 'wrong-secret', 'utf8'), false)
  })
})
