// Offscreen compositor. Service workers cannot create blob URLs, so this page
// stitches tiles, holds the finished PNG, and serves byte ranges of it.
// Tiles are decoded with WebCodecs' ImageDecoder, not a canvas: canvas
// drawImage/getImageData shifted channels by 1 here, which both changed the
// pixels and made the PNG ten times larger.
import { pngEncoder } from './png.js'

const KEEP_MS = 10 * 60_000
let job = null
let latest = null
let expiry = 0

const decode = data => new Blob([Uint8Array.fromBase64(data)], { type: 'image/png' })

function keep(id, blob, width, height) {
  if (latest) URL.revokeObjectURL(latest.url)
  clearTimeout(expiry)
  latest = { id, blob, url: URL.createObjectURL(blob), width, height }
  expiry = setTimeout(() => {
    URL.revokeObjectURL(latest.url)
    latest = null
  }, KEEP_MS)
  return { url: latest.url, size: blob.size, width, height }
}

const handlers = {
  begin({ width, height }) {
    job = { width, height, encoder: pngEncoder(width, height) }
  },
  async band({ rows, tiles }) {
    const stride = job.width * 4
    const pixels = new Uint8Array(stride * rows)
    for (const tile of tiles) {
      const decoder = new ImageDecoder({ data: Uint8Array.fromBase64(tile.data), type: 'image/png', colorSpaceConversion: 'none' })
      const { image } = await decoder.decode()
      try {
        // Tiles overlap by a pixel; crop to this band and column.
        const width = Math.min(image.displayWidth, job.width - tile.x)
        const height = Math.min(image.displayHeight, rows)
        await image.copyTo(pixels, { rect: { x: 0, y: 0, width, height }, layout: [{ offset: tile.x * 4, stride }], format: 'RGBA' })
      } finally {
        image.close()
        decoder.close()
      }
    }
    await job.encoder.write(pixels, rows)
  },
  async finish({ id }) {
    const { width, height, encoder } = job
    job = null
    return keep(id, await encoder.finish(), width, height)
  },
  async single({ id, data }) {
    const blob = decode(data)
    const header = new DataView(await blob.slice(16, 24).arrayBuffer())
    return keep(id, blob, header.getUint32(0), header.getUint32(4))
  },
  async read({ id, start, end }) {
    if (latest?.id !== id) throw new Error('That screenshot is no longer available.')
    return new Uint8Array(await latest.blob.slice(start, end).arrayBuffer()).toBase64()
  },
  abort() {
    job?.encoder.abort()
    job = null
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message.target !== 'offscreen') return
  Promise.resolve()
    .then(() => handlers[message.type](message))
    .then(value => reply({ ok: true, value }), error => reply({ ok: false, error: error.message }))
  return true
})
