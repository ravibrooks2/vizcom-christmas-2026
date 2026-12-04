import { contestants } from '../../../data/contestants.js'
import { winnerPhotos } from '../../../data/photos.js'

const escapeXml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[character]))

/** A clear name card, never another person's photo or decorative artwork. */
export function missingPortraitSource(name, number) {
  const label = number ? `Contestant #${number}` : 'Awaiting winner'
  const status = number ? 'Photo unavailable' : 'The winner will appear here'
  const title = name || 'Winner to be announced'
  const fontSize = title.length > 22 ? 76 : 96
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941" viewBox="0 0 1672 941">
<rect width="1672" height="941" fill="#10291e"/>
<text x="836" y="328" text-anchor="middle" fill="#e0bd72" font-family="Arial, sans-serif" font-size="42">${escapeXml(label)}</text>
<text x="836" y="460" text-anchor="middle" fill="#fff1d3" font-family="Georgia, serif" font-size="${fontSize}" font-weight="bold">${escapeXml(title)}</text>
<text x="836" y="554" text-anchor="middle" fill="#dfd4b7" font-family="Arial, sans-serif" font-size="42">${escapeXml(status)}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function winnerPortraitSources(number) {
  const name = contestants[number]
  const photo = name ? winnerPhotos[number] : null
  const fallback = missingPortraitSource(name, number)
  const fallbackAlt = number
    ? `${name || 'Contestant'}, #${number}. Photo unavailable.`
    : 'Awaiting winner.'
  return {
    photo,
    source: photo || fallback,
    alt: photo ? `Photo of ${name}` : fallbackAlt,
    fallback,
    fallbackAlt,
  }
}
