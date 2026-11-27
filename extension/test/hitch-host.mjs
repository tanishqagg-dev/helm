// Stand-in for Hitch during tests. Speaks Chrome's native messaging framing
// (32-bit little-endian length + UTF-8 JSON), records what it got, replies ok.
import { writeFileSync } from 'node:fs'

const out = process.argv[2]
let buffer = Buffer.alloc(0)
process.stdin.on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk])
  while (buffer.length >= 4) {
    const length = buffer.readUInt32LE(0)
    if (buffer.length < 4 + length) return
    const message = JSON.parse(buffer.subarray(4, 4 + length).toString('utf8'))
    buffer = buffer.subarray(4 + length)
    const png = Buffer.from(message.pngBase64 || '', 'base64')
    writeFileSync(out.replace(/\.json$/, '.png'), png)
    writeFileSync(out, JSON.stringify({
      keys: Object.keys(message), type: message.type, url: message.url, title: message.title,
      width: message.width, height: message.height, pngBytes: png.length,
      pngSignature: png.subarray(0, 8).toString('hex'), messageBytes: length, args: process.argv.slice(3)
    }))
    const reply = Buffer.from(JSON.stringify({ ok: true }))
    const header = Buffer.alloc(4)
    header.writeUInt32LE(reply.length)
    process.stdout.write(Buffer.concat([header, reply]))
  }
})
