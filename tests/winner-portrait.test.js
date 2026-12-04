import test from 'node:test'
import assert from 'node:assert/strict'
import { contestants } from '../src/data/contestants.js'
import { winnerPhotos } from '../src/data/photos.js'
import { missingPortraitSource, winnerPortraitSources } from '../src/features/draw/model/winnerPortrait.js'

const svgFrom = (source) => decodeURIComponent(source.split(',').slice(1).join(','))

test('each contestant uses only their numbered photo, or their own named unavailable card', () => {
  for (const [number, name] of Object.entries(contestants)) {
    const portrait = winnerPortraitSources(number)
    assert.equal(portrait.source, winnerPhotos[number] || portrait.fallback)
    assert.match(portrait.fallback, /^data:image\/svg\+xml;/)
    const svg = svgFrom(portrait.fallback)
    assert.ok(svg.includes(name))
    assert.ok(svg.includes(`Contestant #${number}`))
    assert.ok(svg.includes('Photo unavailable'))
    assert.doesNotMatch(svg, /<image|(?:href|xlink:href)=|placeholder-|<script/i)
    if (winnerPhotos[number]) assert.equal(portrait.alt, `Photo of ${name}`)
    else assert.ok(portrait.alt.includes(name) && portrait.alt.includes('Photo unavailable'))
  }
})

test('missing numbers never borrow the named slideshow extras or illustrations', () => {
  for (const number of ['11', '40', '59', '64', '65']) {
    const portrait = winnerPortraitSources(number)
    assert.equal(portrait.photo, undefined)
    assert.equal(portrait.source, portrait.fallback)
    assert.doesNotMatch(portrait.source, /photos\/|ai-staff-members\//)
  }
})

test('an unassigned winner shows an awaiting state and text stays XML-safe', () => {
  const awaiting = winnerPortraitSources()
  assert.match(svgFrom(awaiting.source), /Awaiting winner/)
  assert.doesNotMatch(svgFrom(awaiting.source), /Photo unavailable|#undefined/)
  const svg = svgFrom(missingPortraitSource('O\'Brien & <Co> "Team"', '01'))
  assert.ok(svg.includes('O&apos;Brien &amp; &lt;Co&gt; &quot;Team&quot;'))
  assert.doesNotMatch(svg, /<Co>|<script/)
})
