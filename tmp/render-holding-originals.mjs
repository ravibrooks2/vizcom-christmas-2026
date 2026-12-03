import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const require = createRequire('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/package.json')
const sharp = require('sharp')
const directory = resolve('tmp/holding-originals')
await mkdir(directory, { recursive: true })
const items = []
for (let number = 1; number <= 12; number++) {
  const id = String(number).padStart(2, '0')
  const file = resolve('public/photos', `placeholder-${id}.svg`)
  const source = await readFile(file)
  const output = resolve(directory, `placeholder-${id}.png`)
  await sharp(source).png().toFile(output)
  const thumb = await sharp(source).resize(480, 270).png().toBuffer()
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="30"><rect width="480" height="30" fill="#202020"/><text x="15" y="22" font-size="21" font-family="sans-serif" fill="white">${id}</text></svg>`)
  const left = ((number - 1) % 3) * 480
  const top = Math.floor((number - 1) / 3) * 300
  items.push({ input: thumb, left, top }, { input: label, left, top: top + 270 })
}
const sheet = resolve(directory, 'contact-sheet.png')
await sharp({ create: { width: 1440, height: 1200, channels: 4, background: '#202020' } }).composite(items).png().toFile(sheet)
await writeFile(resolve(directory, 'inventory.json'), JSON.stringify({ directory, sheet, originals: Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1).padStart(2, '0'), path: resolve(directory, `placeholder-${String(i + 1).padStart(2, '0')}.png`), width: 1920, height: 1080 })) }, null, 2))
console.log(sheet)
