#!/usr/bin/env node
// Renders the new tab glow's first frame to webui/pages/glow-poster.png, the
// same maths as glow.js's shader at t = 0 with the pointer in the middle and
// the new tab page's options. The page shows this still image until someone
// moves the pointer or types, so a new tab never starts WebGL just to sit
// there (the glow freezes when idle anyway).
//
//   node utils/make_glow_poster.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const pages = join(dirname(fileURLToPath(import.meta.url)), '..', 'webui', 'pages')
const src = readFileSync(join(pages, 'glow-data.js'), 'utf8')
const spec = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1))

// newtab.js: mountGlow(sky, { zoom: 0.8, oy: 0.46, sat: 1.15, gain: 1.05, drift: 2.2, lean: 0.8 })
const o = { zoom: 0.8, ox: 0, oy: 0.46, sat: 1.15, gain: 1.05, drift: 2.2, lean: 0.8 }
const W = 384, H = 112
const mouse = [0.5, 0.5]
// The page's 18 px blur, baked in the way the shader does it (glow.js): each
// Gaussian blob widened by the blur, at a typical glow size (1440 x 900
// window: 108% wide, 34vh + 70 px tall). The page tints it at runtime.
const BLUR = [18 / 1555, 18 / 376].map(b => b / o.zoom)
const s2 = BLUR.map(b => spec.sigma * spec.sigma + b * b)
const amp = spec.sigma * spec.sigma / Math.sqrt(s2[0] * s2[1])
const inv = s2.map(v => 1 / (2 * v))
const clamp = v => Math.min(1, Math.max(0, v))

// Blob centres at t = 0: drift offsets, then the lean toward the pointer.
const centres = spec.centers.map(([cx, cy], i) => {
  let x = cx + o.drift * 0.035 * Math.sin(i * 1.7)
  let y = cy + o.drift * 0.035 * Math.cos(i * 2.3)
  const tx = mouse[0] - x, ty = mouse[1] - y
  const k = o.lean * 0.14 * Math.exp(-(tx * tx + ty * ty) * 6)
  return [x + tx * k, y + ty * k]
})

const raw = Buffer.alloc((W * 3 + 1) * H)
for (let row = 0; row < H; row++) {
  raw[row * (W * 3 + 1)] = 0 // filter: none
  for (let col = 0; col < W; col++) {
    let u = (col + 0.5) / W, v = (row + 0.5) / H // v = 0 at the top, as in the shader
    u = clamp((u - 0.5) / o.zoom + 0.5 + o.ox)
    v = clamp((v - 0.5) / o.zoom + 0.5 + o.oy)
    let [r, g, b] = spec.bias
    centres.forEach(([cx, cy], i) => {
      const dx = u - cx, dy = v - cy
      const e = amp * Math.exp(-(dx * dx * inv[0] + dy * dy * inv[1]))
      r += spec.weights[i][0] * e; g += spec.weights[i][1] * e; b += spec.weights[i][2] * e
    })
    r = clamp(r); g = clamp(g); b = clamp(b)
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const at = row * (W * 3 + 1) + 1 + col * 3
    raw[at] = Math.round(clamp((l + (r - l) * o.sat) * o.gain) * 255)
    raw[at + 1] = Math.round(clamp((l + (g - l) * o.sat) * o.gain) * 255)
    raw[at + 2] = Math.round(clamp((l + (b - l) * o.sat) * o.gain) * 255)
  }
}

// A minimal PNG: 8-bit RGB, one IDAT.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body))
  return Buffer.concat([len, body, sum])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(join(pages, 'glow-poster.png'), png)
console.log(`glow-poster.png: ${W}x${H}, ${png.length} bytes`)
