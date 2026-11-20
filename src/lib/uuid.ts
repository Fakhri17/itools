export interface UuidOptions {
  uppercase?: boolean
  hyphens?: boolean
}

export function generateUuids(count: number, options: UuidOptions = {}): string[] {
  const safeCount = Math.max(1, Math.min(100, Math.floor(count)))
  const { uppercase = false, hyphens = true } = options
  const result: string[] = []

  for (let i = 0; i < safeCount; i++) {
    let uuid: string = crypto.randomUUID()
    if (!hyphens) {
      uuid = uuid.replace(/-/g, '')
    }
    if (uppercase) {
      uuid = uuid.toUpperCase()
    }
    result.push(uuid)
  }

  return result
}
