import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'

const srcRoot = fileURLToPath(new URL('../src', import.meta.url))

function resolveTsPath(basePath) {
  if (existsSync(basePath) && !basePath.endsWith('/')) {
    return pathToFileURL(basePath).href
  }
  const withTs = `${basePath}.ts`
  if (existsSync(withTs)) {
    return pathToFileURL(withTs).href
  }
  const indexTs = resolve(basePath, 'index.ts')
  if (existsSync(indexTs)) {
    return pathToFileURL(indexTs).href
  }
  return null
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const url = resolveTsPath(resolve(srcRoot, specifier.slice(2)))
      if (url) return { shortCircuit: true, url }
    }

    if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
      const parentDir = dirname(fileURLToPath(context.parentURL))
      const url = resolveTsPath(resolve(parentDir, specifier))
      if (url) return { shortCircuit: true, url }
    }

    return nextResolve(specifier, context)
  },
})
