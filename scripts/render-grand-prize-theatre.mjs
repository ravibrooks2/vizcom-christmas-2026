import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

// Native-resolution theatre lighting, authored as vectors rather than enlarging
// the smaller imagegen composition reference. Pass a bundled node_modules path
// when Sharp is available through the desktop runtime rather than the project.
const require = createRequire(import.meta.url)
const sharp = require(process.argv[2] ? join(resolve(process.argv[2]), 'sharp') : 'sharp')
const width = 3840
const height = 2160
let seed = 41206
const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const dust = []
for (let i = 0; i < 1700; i++) {
  const side = i % 2
  const progress = random()
  const y = 30 + progress * 1850
  const centre = 95 + progress * 750
  const spread = 70 + progress * 400
  const x = centre + (random() - .5) * spread * 2
  const radius = .35 + random() * 1.1
  const opacity = (.015 + random() * .075) * (1 - progress * .65)
  dust.push(`<circle cx="${(side ? width - x : x).toFixed(2)}" cy="${y.toFixed(2)}" r="${radius.toFixed(2)}" opacity="${opacity.toFixed(3)}"/>`)
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>
  <radialGradient id="room" cx="50%" cy="55%" r="75%"><stop stop-color="#290d20"/><stop offset=".58" stop-color="#190816"/><stop offset="1" stop-color="#08040b"/></radialGradient>
  <radialGradient id="haze"><stop stop-color="#823f45" stop-opacity=".24"/><stop offset=".55" stop-color="#632b3e" stop-opacity=".13"/><stop offset="1" stop-color="#3c182e" stop-opacity="0"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2=".26" y2="1"><stop stop-color="#fff2d6" stop-opacity=".88"/><stop offset=".12" stop-color="#ffda9c" stop-opacity=".5"/><stop offset=".45" stop-color="#ecb16d" stop-opacity=".16"/><stop offset=".84" stop-color="#cf864d" stop-opacity=".035"/><stop offset="1" stop-color="#c37a4c" stop-opacity="0"/></linearGradient>
  <linearGradient id="core" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#fff6dc" stop-opacity=".85"/><stop offset=".16" stop-color="#ffe4b4" stop-opacity=".38"/><stop offset=".65" stop-color="#e0a370" stop-opacity=".04"/><stop offset="1" stop-color="#d5996e" stop-opacity="0"/></linearGradient>
  <radialGradient id="source"><stop stop-color="#fff9e4"/><stop offset=".15" stop-color="#ffeac0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffd498" stop-opacity=".3"/><stop offset="1" stop-color="#e6a16a" stop-opacity="0"/></radialGradient>
  <radialGradient id="floor"><stop stop-color="#ffdda0" stop-opacity=".74"/><stop offset=".24" stop-color="#f7ba73" stop-opacity=".48"/><stop offset=".56" stop-color="#cf794a" stop-opacity=".22"/><stop offset="1" stop-color="#9c3f39" stop-opacity="0"/></radialGradient>
  <radialGradient id="pool"><stop stop-color="#fff0c2" stop-opacity=".8"/><stop offset=".4" stop-color="#ffc67b" stop-opacity=".45"/><stop offset="1" stop-color="#e08b50" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette"><stop offset=".4" stop-color="#06020b" stop-opacity="0"/><stop offset="1" stop-color="#040109" stop-opacity=".42"/></radialGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="29"/></filter>
  <filter id="bloom" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="13"/></filter>
  <g id="lighting">
    <path d="M70 -180 L-500 1840 Q600 2300 1530 1900 L195 -180 Z" fill="url(#beam)" filter="url(#soft)"/>
    <path d="M98 -130 L300 1210 Q530 1450 820 1370 L149 -130 Z" fill="url(#core)" filter="url(#bloom)"/>
    <path d="M96 -130 L720 1690 Q900 1740 1050 1680 L163 -130 Z" fill="url(#core)" opacity=".28" filter="url(#soft)"/>
    <ellipse cx="110" cy="-50" rx="190" ry="245" fill="url(#source)"/>
  </g>
</defs>
<path fill="url(#room)" d="M0 0H3840V2160H0Z"/>
<ellipse cx="580" cy="1500" rx="1000" ry="650" fill="url(#haze)"/>
<ellipse cx="3260" cy="1500" rx="1000" ry="650" fill="url(#haze)"/>
<use href="#lighting"/><use href="#lighting" transform="translate(3840 0) scale(-1 1)"/>
<g fill="#ffe2af">${dust.join('')}</g>
<ellipse cx="1920" cy="2040" rx="1730" ry="195" fill="url(#floor)"/>
<ellipse cx="1920" cy="2020" rx="1330" ry="76" fill="url(#pool)" filter="url(#bloom)"/>
<path fill="url(#vignette)" d="M0 0H3840V2160H0Z"/>
</svg>`

const folder = new URL('../public/backgrounds/', import.meta.url)
await writeFile(new URL('grand-prize-theatre.svg', folder), svg)
const { data, info } = await sharp(Buffer.from(svg), { density: 72 }).removeAlpha().raw()
  .toBuffer({ resolveWithObject: true })
if (info.width !== width || info.height !== height) throw new Error('The theatre background must be native 3840 × 2160.')
const webp = await sharp(data, { raw: info }).webp({ lossless: true, effort: 6 }).toBuffer()
const decoded = await sharp(webp).removeAlpha().raw().toBuffer()
if (!data.equals(decoded)) throw new Error('Lossless background pixels differ from the vector render.')
await writeFile(new URL('grand-prize-theatre-4k.webp', folder), webp)
console.log(`Saved ${width} × ${height} theatre background (${(webp.length / 1024).toFixed(0)} KiB), lossless pixel equality verified.`)
