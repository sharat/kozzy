import { Transform, type TransformCallback } from 'node:stream'
import { processLines, processJson } from './process.js'

export class CompactStream extends Transform {
  exitCode: number = 0
  private _buffer: Buffer[] = []

  constructor() {
    super()
  }

  override _transform(chunk: Buffer, _encoding: BufferEncoding, cb: TransformCallback): void {
    this._buffer.push(chunk)
    cb()
  }

  override _flush(cb: TransformCallback): void {
    const content = Buffer.concat(this._buffer).toString().trim()
    
    // Try JSON first (ktlint --reporter json), then regular ktlint text output
    let dataMap = processJson(content)
    if (dataMap.size === 0) {
      dataMap = processLines(content.split('\n'))
    }

    this.exitCode = dataMap.size > 0 ? 1 : 0
    cb()
  }
}

export default CompactStream