import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  canAttemptChunkReload,
  clearChunkReloadAttempt,
  isChunkLoadError,
  recordChunkReloadAttempt,
  type StorageLike,
} from '@/lib/chunkRecovery'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

describe('chunkRecovery', () => {
  it('detects chunk load errors across browsers', () => {
    assert.equal(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Tool.js')), true)
    assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true)
    assert.equal(isChunkLoadError(new Error('error loading dynamically imported module')), true)
    assert.equal(isChunkLoadError({ name: 'ChunkLoadError', message: 'timeout' }), true)
    assert.equal(isChunkLoadError(new Error('Normal application error')), false)
    assert.equal(isChunkLoadError(null), false)
  })

  it('allows one auto-reload per path within cooldown window and resets after clear', () => {
    const storage = createMemoryStorage()
    const t0 = 1_000_000

    assert.equal(canAttemptChunkReload('/json-formatter', storage, t0), true)

    recordChunkReloadAttempt('/json-formatter', storage, t0)
    assert.equal(canAttemptChunkReload('/json-formatter', storage, t0 + 5_000), false)
    assert.equal(canAttemptChunkReload('/base64', storage, t0 + 5_000), true)
    assert.equal(canAttemptChunkReload('/json-formatter', storage, t0 + 20_000), true)

    clearChunkReloadAttempt(storage)
    assert.equal(canAttemptChunkReload('/json-formatter', storage, t0 + 1_000), true)
  })
})
