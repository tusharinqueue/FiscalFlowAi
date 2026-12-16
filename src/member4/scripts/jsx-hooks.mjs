// Transforms .jsx modules to ESM via Vite's Oxc transformer for Node's built-in test runner
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { transformWithOxc } from 'vite'

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (error) {
    // Allow extensionless relative imports inside .jsx modules (e.g. './goalsContextValue4')
    if (error.code === 'ERR_MODULE_NOT_FOUND' && (specifier.startsWith('./') || specifier.startsWith('../'))) {
      for (const ext of ['.js', '.jsx']) {
        try {
          return await nextResolve(`${specifier}${ext}`, context)
        } catch {
          // Try next extension
        }
      }
    }
    throw error
  }
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.jsx') && !url.includes('/node_modules/')) {
    const filePath = fileURLToPath(url)
    const source = await readFile(filePath, 'utf8')
    const result = await transformWithOxc(source, filePath, {
      lang: 'jsx',
      jsx: { runtime: 'automatic' },
      sourceType: 'module',
    })
    return {
      format: 'module',
      shortCircuit: true,
      source: result.code,
    }
  }
  return nextLoad(url, context)
}
