export interface JsonErrorDetail {
  message: string
  line: number | null
  column: number | null
  position: number | null
}

export type JsonResult =
  | { ok: true; value: string }
  | { ok: false; error: JsonErrorDetail }

export type JsonValidationResult =
  | { ok: true }
  | { ok: false; error: JsonErrorDetail }

function positionToLineColumn(input: string, position: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(position, input.length))
  let line = 1
  let column = 1

  for (let i = 0; i < clamped; i++) {
    if (input[i] === '\n') {
      line += 1
      column = 1
    } else {
      column += 1
    }
  }

  return { line, column }
}

function parseJsonSyntaxError(input: string, error: unknown): JsonErrorDetail {
  const message = error instanceof Error ? error.message : 'Invalid JSON.'

  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i)
  if (lineColMatch?.[1] && lineColMatch[2]) {
    return {
      message,
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
      position: null,
    }
  }

  const posMatch = message.match(/position\s+(\d+)/i)
  if (posMatch?.[1]) {
    const position = Number(posMatch[1])
    const { line, column } = positionToLineColumn(input, position)
    return {
      message,
      line,
      column,
      position,
    }
  }

  return {
    message,
    line: null,
    column: null,
    position: null,
  }
}

type ParseResult = { ok: true; value: unknown } | { ok: false; error: JsonErrorDetail }

function parseJson(input: string): ParseResult {
  if (!input.trim()) {
    return {
      ok: false,
      error: {
        message: 'JSON input is empty.',
        line: null,
        column: null,
        position: null,
      },
    }
  }

  try {
    return { ok: true, value: JSON.parse(input) as unknown }
  } catch (error: unknown) {
    return { ok: false, error: parseJsonSyntaxError(input, error) }
  }
}

function sortValueKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValueKeys)
  }
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortValueKeys(record[key])
    }
    return sorted
  }
  return value
}

export function validateJson(input: string): JsonValidationResult {
  const parsed = parseJson(input)
  return parsed.ok ? { ok: true } : parsed
}

export function formatJson(
  input: string,
  indent: number | '\t' = 2,
  sortKeys = false,
): JsonResult {
  const parsed = parseJson(input)
  if (!parsed.ok) return parsed
  const value = sortKeys ? sortValueKeys(parsed.value) : parsed.value
  return { ok: true, value: JSON.stringify(value, null, indent) }
}

export function minifyJson(input: string, sortKeys = false): JsonResult {
  const parsed = parseJson(input)
  if (!parsed.ok) return parsed
  const value = sortKeys ? sortValueKeys(parsed.value) : parsed.value
  return { ok: true, value: JSON.stringify(value) }
}

export type JsonAction = 'format' | 'minify' | 'validate'

export interface JsonTask {
  action: JsonAction
  input: string
  indent: number | '\t'
  sortKeys?: boolean
}

export type JsonTaskResult =
  | { ok: true; value: string | null }
  | { ok: false; error: JsonErrorDetail }

export function runJsonTask(task: JsonTask): JsonTaskResult {
  const sortKeys = task.sortKeys === true
  switch (task.action) {
    case 'format':
      return formatJson(task.input, task.indent, sortKeys)
    case 'minify':
      return minifyJson(task.input, sortKeys)
    case 'validate': {
      const result = validateJson(task.input)
      return result.ok ? { ok: true, value: null } : result
    }
  }
}
