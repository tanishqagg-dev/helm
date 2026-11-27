// Streams RGBA rows into one PNG, one band at a time, so the image can be far
// taller than any canvas (32767 px) and never sits in memory uncompressed.
const SIGNATURE = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let crc = index
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  return crc
})

function chunk(type, data = new Uint8Array()) {
  const header = new Uint8Array(8)
  const trailer = new Uint8Array(4)
  new DataView(header.buffer).setUint32(0, data.length)
  header.set(new TextEncoder().encode(type), 4)
  let crc = 0xffffffff
  for (let i = 4; i < 8; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ header[i]) & 255]
  for (let i = 0; i < data.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ data[i]) & 255]
  new DataView(trailer.buffer).setUint32(0, (crc ^ 0xffffffff) >>> 0)
  return [header, data, trailer]
}

export function pngEncoder(width, height) {
  const ihdr = new Uint8Array(13)
  const view = new DataView(ihdr.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  ihdr.set([8, 6, 0, 0, 0], 8) // 8-bit RGBA, deflate, adaptive filters, no interlace.
  const parts = [SIGNATURE, ...chunk('IHDR', ihdr)]
  const stream = new CompressionStream('deflate') // zlib framing, as PNG requires.
  const writer = stream.writable.getWriter()
  const drained = (async () => {
    for await (const data of stream.readable) parts.push(...chunk('IDAT', data))
  })()
  drained.catch(() => {})
  const stride = width * 4
  let previous = new Uint8Array(stride)
  let written = 0

  return {
    // pixels: tightly packed RGBA, `rows` rows of `width` pixels.
    async write(pixels, rows) {
      const batch = Math.max(1, Math.floor(8_000_000 / stride))
      for (let y = 0; y < rows; y += batch) {
        const count = Math.min(batch, rows - y)
        const data = pixels.subarray(y * stride, (y + count) * stride)
        const out = new Uint8Array((stride + 1) * count)
        for (let row = 0; row < count; row++) {
          const source = row * stride
          const target = row * (stride + 1)
          // "Up" filter: store each byte minus the byte above it. Screenshots
          // repeat vertically, so this compresses far better than no filter.
          out[target] = 2
          for (let i = 0; i < stride; i++) out[target + 1 + i] = data[source + i] - previous[i]
          previous = data.subarray(source, source + stride)
        }
        previous = previous.slice()
        written += count
        await writer.write(out)
      }
    },
    async finish() {
      if (written !== height) throw new Error(`Encoded ${written} of ${height} rows.`)
      await writer.close()
      await drained
      return new Blob([...parts, ...chunk('IEND')], { type: 'image/png' })
    },
    abort() {
      return writer.abort().catch(() => {})
    }
  }
}
