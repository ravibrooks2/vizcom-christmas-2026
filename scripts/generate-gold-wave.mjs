import { writeFile } from 'node:fs/promises'

// A reproducible vector version of the gold-dust reference, in 4K canvas units.
// Group round-capped points into paths so the background needs few SVG nodes.
const width = 3840
const height = 2160
let seed = 20261201

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

function normal() {
  return Math.sqrt(-2 * Math.log(Math.max(random(), 1e-10))) * Math.cos(2 * Math.PI * random())
}

const anchors = [
  [0, 0.49], [0.14, 0.43], [0.27, 0.48], [0.45, 0.64],
  [0.65, 0.83], [0.84, 0.92], [1, 0.94],
]

function wave(t) {
  let index = 0
  while (index < anchors.length - 2 && t > anchors[index + 1][0]) index += 1
  const start = anchors[index]
  const end = anchors[index + 1]
  const before = anchors[Math.max(0, index - 1)]
  const after = anchors[Math.min(anchors.length - 1, index + 2)]
  const span = end[0] - start[0]
  const u = (t - start[0]) / span
  const startSlope = (end[1] - before[1]) / (end[0] - before[0]) * span
  const endSlope = (after[1] - start[1]) / (after[0] - start[0]) * span
  return ((2 * u ** 3 - 3 * u ** 2 + 1) * start[1]
    + (u ** 3 - 2 * u ** 2 + u) * startSlope
    + (-2 * u ** 3 + 3 * u ** 2) * end[1]
    + (u ** 3 - u ** 2) * endSlope) * height
}

function spread(t) {
  return 21 + 85 * Math.exp(-((t / 0.09) ** 2)) + 120 * t ** 2
}

const colors = ['#966014', '#bd821c', '#dca72f', '#f2c64f', '#ffdf80', '#fff1be']
const diameters = [1.2, 1.8, 2.6, 3.6, 4.8]
const opacities = [0.38, 0.58, 0.76, 0.92, 1]
const groups = new Map()
let particles = 0

function addParticle(t, y, brightness = 0) {
  if (y < height * 0.3 || y > height + 4) return
  const tone = random() + brightness
  const color = tone < 0.11 ? 0 : tone < 0.32 ? 1 : tone < 0.63 ? 2
    : tone < 0.84 ? 3 : tone < 0.97 ? 4 : 5
  const size = random()
  const diameter = size < 0.14 ? 0 : size < 0.53 ? 1 : size < 0.85 ? 2 : size < 0.98 ? 3 : 4
  const opacity = Math.min(opacities.length - 1,
    Math.max(0, Math.floor(random() * opacities.length + brightness * 3)))
  const key = `${color}:${diameter}:${opacity}`
  if (!groups.has(key)) groups.set(key, { color, diameter, opacity, points: [] })
  groups.get(key).points.push(`M${(t * width).toFixed(1)} ${y.toFixed(1)}h.01`)
  particles += 1
}

// The main ribbon narrows at its crest and opens out toward the bottom right.
for (let i = 0; i < 76000; i += 1) {
  const t = random() ** 0.88
  addParticle(t, wave(t) + normal() * spread(t), 0.06)
}

// Airy dust above the ribbon makes a fan, without filling the heading's space.
for (let i = 0; i < 32000; i += 1) {
  const t = random() ** 0.65
  const drift = Math.abs(normal()) * (18 + 370 * t ** 2)
  addParticle(t, wave(t) - drift + normal() * 14, -0.06)
}

// Closely spaced particles create subtle flowing strands, rather than lines.
for (let strand = 0; strand < 7; strand += 1) {
  const phase = strand * 0.92
  for (let i = 0; i < 2000; i += 1) {
    const t = random()
    const offset = Math.sin(t * 7.5 + phase) * spread(t) * 0.65
    addParticle(t, wave(t) + offset + normal() * (3 + t * 7), 0.12)
  }
}

const paths = Array.from(groups.values(), ({ color, diameter, opacity, points }) => (
  `  <path stroke="${colors[color]}" stroke-width="${diameters[diameter]}" opacity="${opacities[opacity]}" d="${points.join('')}"/>`
))
const svg = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  '  <title>Gold particle wave on black</title>',
  '  <desc>A fine gold-dust ribbon crests on the left and flows into a broad fan at the lower right, leaving dark space above.</desc>',
  `  <rect width="${width}" height="${height}" fill="#000"/>`,
  '  <g fill="none" stroke-linecap="round">',
  ...paths,
  '  </g>',
  '</svg>',
  '',
].join('\n')

const destination = new URL('../public/backgrounds/gold-particle-wave.svg', import.meta.url)
await writeFile(destination, svg)
console.log(`Saved ${particles.toLocaleString('en-AU')} vector particles in ${paths.length} paths (${(Buffer.byteLength(svg) / 1024).toFixed(0)} KiB).`)
