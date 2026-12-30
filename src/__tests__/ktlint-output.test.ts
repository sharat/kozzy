import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Fixtures are real ktlint output; only the project path was shortened to /project
const BIN = resolve(import.meta.dirname, '../../dist/bin/cmd.js')
const FIXTURES = resolve(import.meta.dirname, 'fixtures')

function runCLI(input: string) {
  return spawnSync(process.execPath, [BIN, '--stdin'], {
    input,
    encoding: 'utf8',
    timeout: 5000,
    // Colors are enabled when CI is set, which would break matching on the output
    env: { ...process.env, NO_COLOR: '1' },
  })
}

describe.each(['1.8.0', '2.0.0'])('ktlint %s output', (version) => {
  it.each(['text', 'json', 'json-with-logs'])('reports every violation from %s', (format) => {
    const result = runCLI(readFileSync(resolve(FIXTURES, `ktlint-${version}-${format}.txt`), 'utf8'))

    expect(result.stderr).not.toContain('Error')
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('/project/src/Foo.kt')
    expect(result.stdout).toContain('/project/src/Main.kt')
    expect(result.stdout).toMatch(/Unnecessary semicolon.* \(standard:(no-semi|semicolon)\)/)
    expect(result.stdout.match(/^\d+:\d+ /gm)).toHaveLength(7)
  })

  it('exits 0 for a clean JSON report preceded by logs', () => {
    const [log] = readFileSync(resolve(FIXTURES, `ktlint-${version}-json-with-logs.txt`), 'utf8').split('\n')
    const result = runCLI(`${log}\n[\n]\n`)
    expect(result.status).toBe(0)
    expect(result.stdout).toBe('')
  })
})
