const RELOAD_STORAGE_KEY = 'itools:chunk-reload'
const RELOAD_COOLDOWN_MS = 15_000

const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /loading chunk [\w-]+ failed/i,
  /loading css chunk [\w-]+ failed/i,
  /unable to preload css/i,
]

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null
  } catch {
    return null
  }
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message: unknown }).message
    return typeof message === 'string' ? message : ''
  }
  return ''
}

function readErrorName(error: unknown): string {
  if (error instanceof Error) return error.name
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const name = (error as { name: unknown }).name
    return typeof name === 'string' ? name : ''
  }
  return ''
}

export function isChunkLoadError(error: unknown): boolean {
  if (readErrorName(error) === 'ChunkLoadError') return true
  const message = readErrorMessage(error)
  if (!message) return false
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

export function canAttemptChunkReload(
  path: string,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now(),
): boolean {
  if (!storage) return false
  try {
    const raw = storage.getItem(RELOAD_STORAGE_KEY)
    if (!raw) return true
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return true
    const record = parsed as { path?: unknown; at?: unknown }
    if (record.path !== path || typeof record.at !== 'number') return true
    return now - record.at > RELOAD_COOLDOWN_MS
  } catch {
    return true
  }
}

export function recordChunkReloadAttempt(
  path: string,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now(),
): void {
  if (!storage) return
  try {
    storage.setItem(RELOAD_STORAGE_KEY, JSON.stringify({ path, at: now }))
  } catch {
  }
}

export function clearChunkReloadAttempt(
  storage: Pick<StorageLike, 'removeItem'> | null = getDefaultStorage(),
): void {
  if (!storage) return
  try {
    storage.removeItem(RELOAD_STORAGE_KEY)
  } catch {
  }
}
