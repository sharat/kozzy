import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'

// Runs in plain Node so the built package is resolved through its own "exports" map
function runNode(inputType: 'module' | 'commonjs', code: string) {
  return spawnSync(process.execPath, [`--input-type=${inputType}`, '-e', code], {
    cwd: import.meta.dirname,
    encoding: 'utf8',
    timeout: 5000,
  })
}

const PRINT = 'console.log(typeof CompactStream, CompactStream === kozzy.default)'

describe('built package', () => {
  it('can be loaded with import', () => {
    const result = runNode('module', `import * as kozzy from 'kozzy'; const { CompactStream } = kozzy; ${PRINT}`)
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout.trim()).toBe('function true')
  })

  it('can be loaded with require', () => {
    const result = runNode('commonjs', `const kozzy = require('kozzy'); const { CompactStream } = kozzy; ${PRINT}`)
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout.trim()).toBe('function true')
  })
})
