export interface JsonToTsOptions {
  rootName: string
  useTypeAlias: boolean
  exportTypes: boolean
  readonlyProps: boolean
}

interface PropertyDef {
  name: string
  type: string
  optional: boolean
}

interface ObjectDef {
  name: string
  properties: PropertyDef[]
}

const VALID_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function toPascalCase(raw: string): string {
  const cleaned = raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

  if (!cleaned) return 'Item'
  return /^\d/.test(cleaned) ? `T${cleaned}` : cleaned
}

function singularize(word: string): string {
  if (word.endsWith('ies') && word.length > 3) return `${word.slice(0, -3)}y`
  if (word.endsWith('ses') && word.length > 3) return word.slice(0, -2)
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 2) return word.slice(0, -1)
  return word
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function formatPropertyName(name: string): string {
  return VALID_IDENTIFIER.test(name) ? name : JSON.stringify(name)
}

function uniqueUnion(types: string[]): string {
  const unique = Array.from(new Set(types))
  if (unique.length === 0) return 'unknown'
  if (unique.length === 1) return unique[0] ?? 'unknown'
  return unique.join(' | ')
}

function wrapArrayElement(type: string): string {
  return type.includes(' | ') ? `(${type})[]` : `${type}[]`
}

export function jsonToTypeScript(input: string, options: JsonToTsOptions): string {
  if (!input.trim()) {
    throw new Error('Paste JSON input to generate TypeScript definitions.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(input) as unknown
  } catch (err: unknown) {
    throw new Error(`Invalid JSON: ${err instanceof Error ? err.message : 'malformed input'}`)
  }

  const rootName = toPascalCase(options.rootName || 'Root')
  const definitions: ObjectDef[] = []
  const usedNames = new Set<string>()
  const signatureToName = new Map<string, string>()

  function allocateName(base: string): string {
    if (!usedNames.has(base)) {
      usedNames.add(base)
      return base
    }
    let counter = 2
    while (usedNames.has(`${base}${counter}`)) {
      counter += 1
    }
    const candidate = `${base}${counter}`
    usedNames.add(candidate)
    return candidate
  }

  function registerObject(preferredName: string, records: Record<string, unknown>[]): string {
    const keyOrder: string[] = []
    const keyCounts = new Map<string, number>()
    const keyValues = new Map<string, unknown[]>()

    for (const record of records) {
      for (const [key, value] of Object.entries(record)) {
        if (!keyCounts.has(key)) {
          keyOrder.push(key)
          keyCounts.set(key, 0)
          keyValues.set(key, [])
        }
        keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1)
        keyValues.get(key)?.push(value)
      }
    }

    const properties: PropertyDef[] = keyOrder.map((key) => {
      const values = keyValues.get(key) ?? []
      const optional = (keyCounts.get(key) ?? 0) < records.length
      const propHint = toPascalCase(key)
      const type = inferValuesType(values, propHint)
      return { name: key, type, optional }
    })

    const signature = properties
      .map((prop) => `${prop.name}${prop.optional ? '?' : ''}:${prop.type}`)
      .join(';')

    if (preferredName !== rootName) {
      const existing = signatureToName.get(signature)
      if (existing) return existing
    }

    const name = allocateName(preferredName)
    signatureToName.set(signature, name)
    definitions.push({ name, properties })
    return name
  }

  function inferValuesType(values: unknown[], nameHint: string): string {
    if (values.length === 0) return 'unknown'

    const objectValues: Record<string, unknown>[] = []
    const nonObjectTypes: string[] = []

    for (const value of values) {
      if (isPlainObject(value)) {
        objectValues.push(value)
      } else {
        nonObjectTypes.push(inferSingleType(value, nameHint))
      }
    }

    const unionParts = [...nonObjectTypes]
    if (objectValues.length > 0) {
      unionParts.unshift(registerObject(nameHint, objectValues))
    }
    return uniqueUnion(unionParts)
  }

  function inferSingleType(value: unknown, nameHint: string): string {
    if (value === null) return 'null'
    if (typeof value === 'string') return 'string'
    if (typeof value === 'number') return 'number'
    if (typeof value === 'boolean') return 'boolean'

    if (Array.isArray(value)) {
      if (value.length === 0) return 'unknown[]'
      const itemHint = toPascalCase(singularize(nameHint))
      const elementType = inferValuesType(value, itemHint)
      return wrapArrayElement(elementType)
    }

    if (isPlainObject(value)) {
      return registerObject(nameHint, [value])
    }

    return 'unknown'
  }

  const exportPrefix = options.exportTypes ? 'export ' : ''
  const readonlyPrefix = options.readonlyProps ? 'readonly ' : ''

  function renderObjectDef(def: ObjectDef): string {
    const header = options.useTypeAlias
      ? `${exportPrefix}type ${def.name} = {`
      : `${exportPrefix}interface ${def.name} {`

    if (def.properties.length === 0) {
      return options.useTypeAlias
        ? `${exportPrefix}type ${def.name} = Record<string, unknown>`
        : `${header}\n}`
    }

    const body = def.properties
      .map(
        (prop) =>
          `  ${readonlyPrefix}${formatPropertyName(prop.name)}${prop.optional ? '?' : ''}: ${prop.type}`,
      )
      .join('\n')

    return `${header}\n${body}\n}`
  }

  if (isPlainObject(parsed)) {
    registerObject(rootName, [parsed])
    const ordered = definitions.slice().reverse()
    return ordered.map(renderObjectDef).join('\n\n')
  }

  const rootType = inferSingleType(parsed, `${rootName}Item`)
  const blocks = definitions.slice().reverse().map(renderObjectDef)
  blocks.unshift(`${exportPrefix}type ${rootName} = ${rootType}`)
  return blocks.join('\n\n')
}
