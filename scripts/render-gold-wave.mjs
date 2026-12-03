import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

// Render the vector master offline; the presentation only decodes the result.
// Optionally pass a node_modules directory containing sharp (e.g. bundled tools).
const require = createRequire(import.meta.url)
const sharp = require(process.argv[2] ? join(resolve(process.argv[2]), 'sharp') : 'sharp')
const source = new URL('../public/backgrounds/gold-particle-wave.svg', import.meta.url)
const destination = new URL('../public/backgrounds/gold-particle-wave-4k.webp', import.meta.url)

const { data, info } = await sharp(await readFile(source), { density: 72 })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
if (info.width !== 3840 || info.height !== 2160) {
  throw new Error('The vector master must render at 3840 by 2160 pixels.')
}
const webp = await sharp(data, { raw: info }).webp({ lossless: true, effort: 6 }).toBuffer()
const decoded = await sharp(webp).removeAlpha().raw().toBuffer()
if (!data.equals(decoded)) throw new Error('The runtime image must preserve every rendered pixel.')
await writeFile(destination, webp)
console.log(`Saved lossless ${info.width} x ${info.height} WebP (${(webp.length / 1024).toFixed(0)} KiB); pixel equality verified.`)
