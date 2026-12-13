import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const appDir = path.join(process.cwd(), 'src', 'app')

const glyph = `
    <path d="M250 164c-46-26-98-27-138-12-9 3-15 10-15 19v195c0 10 9 17 19 13 41-16 92-14 134 9z" fill="#ffffff"/>
    <path d="M262 164c46-26 98-27 138-12 9 3 15 10 15 19v195c0 10-9 17-19 13-41-16-92-14-134 9z" fill="#ffffff"/>`

const buildSvg = ({ rounded = true, glyphScale = 1.12 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3B6DFB"/>
      <stop offset="1" stop-color="#6A45F5"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.22" cy="0.12" r="0.9">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" ${rounded ? 'rx="116"' : ''} fill="url(#bg)"/>
  <rect width="512" height="512" ${rounded ? 'rx="116"' : ''} fill="url(#glow)"/>
  <g transform="translate(256 256) scale(${glyphScale}) translate(-256 -256)">${glyph}
  </g>
</svg>`

const appleSvg = buildSvg({ rounded: false, glyphScale: 0.98 })
const iconSvg = buildSvg()

fs.writeFileSync(path.join(appDir, 'icon.svg'), `${iconSvg}\n`)
await sharp(Buffer.from(appleSvg)).resize(180, 180).png().toFile(path.join(appDir, 'apple-icon.png'))

const sizes = [16, 24, 32, 48, 64, 128, 256]

async function bmpFrame(size) {
  const rgba = await sharp(Buffer.from(iconSvg)).resize(size, size).ensureAlpha().raw().toBuffer()
  const rowBytes = size * 4
  const maskRowBytes = Math.ceil(size / 8 / 4) * 4
  const imageSize = rowBytes * size + maskRowBytes * size
  const header = Buffer.alloc(40)
  header.writeUInt32LE(40, 0)
  header.writeInt32LE(size, 4)
  header.writeInt32LE(size * 2, 8)
  header.writeUInt16LE(1, 12)
  header.writeUInt16LE(32, 14)
  header.writeUInt32LE(0, 16)
  header.writeUInt32LE(imageSize, 20)
  header.writeInt32LE(0, 24)
  header.writeInt32LE(0, 28)
  header.writeUInt32LE(0, 32)
  header.writeUInt32LE(0, 36)

  const pixels = Buffer.alloc(rowBytes * size)
  for (let y = 0; y < size; y++) {
    const srcRow = y * rowBytes
    const dstRow = (size - 1 - y) * rowBytes
    for (let x = 0; x < size; x++) {
      const s = srcRow + x * 4
      const d = dstRow + x * 4
      pixels[d] = rgba[s + 2]
      pixels[d + 1] = rgba[s + 1]
      pixels[d + 2] = rgba[s]
      pixels[d + 3] = rgba[s + 3]
    }
  }

  const mask = Buffer.alloc(maskRowBytes * size)
  for (let y = 0; y < size; y++) {
    const srcRow = y * rowBytes
    const dstRow = (size - 1 - y) * maskRowBytes
    for (let x = 0; x < size; x++) {
      if (rgba[srcRow + x * 4 + 3] === 0) {
        mask[dstRow + (x >> 3)] |= 0x80 >> (x & 7)
      }
    }
  }

  return Buffer.concat([header, pixels, mask])
}

const frames = []
for (const size of sizes) frames.push({ size, data: await bmpFrame(size) })

const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(frames.length, 4)

const dir = Buffer.alloc(16 * frames.length)
let offset = 6 + dir.length
frames.forEach((frame, i) => {
  const entry = i * 16
  dir.writeUInt8(frame.size >= 256 ? 0 : frame.size, entry + 0)
  dir.writeUInt8(frame.size >= 256 ? 0 : frame.size, entry + 1)
  dir.writeUInt8(0, entry + 2)
  dir.writeUInt8(0, entry + 3)
  dir.writeUInt16LE(1, entry + 4)
  dir.writeUInt16LE(32, entry + 6)
  dir.writeUInt32LE(frame.data.length, entry + 8)
  dir.writeUInt32LE(offset, entry + 12)
  offset += frame.data.length
})

fs.writeFileSync(path.join(appDir, 'favicon.ico'), Buffer.concat([header, dir, ...frames.map((f) => f.data)]))

for (const size of [16, 32]) {
  await sharp(Buffer.from(iconSvg)).resize(size, size).png().toFile(`preview-${size}.png`)
}
console.log('wrote icon.svg, apple-icon.png (180), favicon.ico (' + sizes.join('/') + ')')
