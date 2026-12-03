import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Export approved upscaled presentation copies; keep generated originals untouched.
// Optionally pass a node_modules directory containing sharp (e.g. bundled tools).
const require = createRequire(import.meta.url)
const sharp = require(process.argv[2] ? join(resolve(process.argv[2]), 'sharp') : 'sharp')
const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const sourceDirectory = join(projectRoot, 'artwork/holding/originals')
const outputDirectory = join(projectRoot, 'public/photos')
const width = 3840
const height = 2160
// Small-radius luminance sharpening, with conservative bright/dark limits to
// retain the painted detail without introducing bright rims around silhouettes.
const sharpening = { sigma: 0.5, m1: 0.3, m2: 0.6, x1: 2, y2: 2, y3: 2 }
const ids = Array.from({ length: 10 }, (_, index) => String(index + 3).padStart(2, '0'))

// Preflight every source before writing any outputs. Missing or transparent
// artwork must be resolved rather than silently replaced by a fallback image.
const sources = []
for (const id of ids) {
  const name = `placeholder-${id}.png`
  const source = await readFile(join(sourceDirectory, name))
  const metadata = await sharp(source).metadata()
  if (!metadata.width || !metadata.height) throw new Error(`Missing source dimensions: ${name}`)
  if (metadata.hasAlpha && !(await sharp(source).stats()).isOpaque) {
    throw new Error(`Holding artwork must be fully opaque: ${name}`)
  }
  sources.push({ name, source, metadata })
}

await mkdir(outputDirectory, { recursive: true })
for (const { name, source, metadata } of sources) {
  const { data, info } = await sharp(source)
    .resize(width, height, { fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 })
    .sharpen(sharpening)
    .toColourspace('srgb')
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    .toBuffer({ resolveWithObject: true })
  if (info.width !== width || info.height !== height || info.channels !== 3) {
    throw new Error(`Unexpected RGB export dimensions or channels: ${name}`)
  }
  await writeFile(join(outputDirectory, name), data)
  console.log(`${name}: ${metadata.width} x ${metadata.height} (${source.length.toLocaleString('en-US')} bytes)` +
    ` -> ${info.width} x ${info.height} RGB lossless PNG (${data.length.toLocaleString('en-US')} bytes)`)
}
console.log('Exported 10 upscaled 4K holding images; original generated pixels remain in artwork/holding/originals/.')
