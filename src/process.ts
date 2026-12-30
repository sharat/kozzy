import pc from 'picocolors'
import table from 'text-table'
import type { KtlintJsonOutput, KtlintFile, LintResult } from './types.js'

const LINE_RE = /(.+\.\w+):(\d+:\d+):\s(.+)/i

// Parse regular ktlint text output (fallback)
export function extractLine(line: string): LintResult | null {
  const [, path, position, message] = line.match(LINE_RE) ?? []
  if (!path || !position || !message) return null
  return { path, line: position, message }
}

export function buildResultMap(lines: string[]): Map<string, LintResult[]> {
  const dataMap = new Map<string, LintResult[]>()
  for (const line of lines) {
    const data = extractLine(line)
    if (data == null) continue
    if (!dataMap.has(data.path)) {
      dataMap.set(data.path, [])
    }
    dataMap.get(data.path)!.push(data)
  }
  return dataMap
}

// ktlint logs to stdout as well, so warnings can surround the JSON report
function extractJson(output: string): string {
  const lines = output.split('\n')
  const start = lines.findIndex((line) => /^[[{]/.test(line))
  const end = lines.findLastIndex((line) => /[\]}]\s*$/.test(line))
  return start === -1 ? '' : lines.slice(start, end + 1).join('\n')
}

// Parse ktlint JSON output (primary)
export function parseKtlintJson(json: string): Map<string, LintResult[]> {
  const dataMap = new Map<string, LintResult[]>()
  
  try {
    const parsed = JSON.parse(extractJson(json)) as KtlintJsonOutput | KtlintFile[]
    
    // Handle both formats: { errors: [...] } or [...]
    const files: KtlintFile[] = Array.isArray(parsed) ? parsed : parsed.errors || []
    
    for (const file of files) {
      if (!file.file || !Array.isArray(file.errors)) continue
      
      const results: LintResult[] = file.errors.map((err) => ({
        path: file.file,
        line: `${err.line}:${err.column}`,
        message: err.rule ? `${err.message} (${err.rule})` : err.message,
      }))
      
      dataMap.set(file.file, results)
    }
  } catch {
    // Not valid JSON, return empty map
  }
  
  return dataMap
}

export function printResults(dataMap: Map<string, LintResult[]>): void {
  dataMap.forEach((results, filePath) => {
    console.log('\n' + pc.underline(filePath))
    const rows = results.map((r) => [pc.gray(r.line), r.message])
    console.log(table(rows))
  })
}

export function processLines(lines: string[]): Map<string, LintResult[]> {
  const dataMap = buildResultMap(lines)
  printResults(dataMap)
  return dataMap
}

export function processJson(json: string): Map<string, LintResult[]> {
  const dataMap = parseKtlintJson(json)
  printResults(dataMap)
  return dataMap
}