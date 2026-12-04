import test from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { presentationImagePaths } from '../src/features/startup/presentationAssets.js'

test('startup image dependencies exist and SVGs have no untracked external images', async () => {
  const publicDirectory = new URL('../public/', import.meta.url)
  for (const imagePath of presentationImagePaths) {
    const fileUrl = new URL(imagePath, publicDirectory)
    await assert.doesNotReject(access(fileUrl), `Missing startup image: ${imagePath}`)
    if (imagePath.endsWith('.svg')) {
      const svg = await readFile(fileUrl, 'utf8')
      assert.doesNotMatch(svg, /(?:href|xlink:href)=["'](?!#)/,
        `SVG has an external dependency to add to startup preload: ${fileURLToPath(fileUrl)}`)
    }
  }
})
