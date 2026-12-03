import { useRef } from 'react'
import { fixedPresentLayout } from '../features/draw/model/cornerLayout.js'
import { useFestiveAccentMotion } from '../features/draw/hooks/useFestiveAccentMotion.js'

const bottomCorners = ['left', 'right']
// Follow the raised cable; its centre attachment sits above the viewport.
const lights = [
  [40, 78.47], [153, 111.39], [270, 129.9], [389, 132.96], [507, 120.72],
  [625, 93.71], [742, 52.74], [858, -1.46], [975, -50.4], [1092, 16.04],
  [1209, 67.56], [1327, 104.41], [1445, 126.08], [1563, 132.58],
  [1680, 124.03], [1797, 100.57], [1910, 63.74],
]
// Three pennants on each cable span, each in a gap between light bulbs.
const flags = [212, 448, 684, 1268, 1504, 1738.5].map((x) => {
  const left = x < 960
  const t = left ? (-960 + Math.sqrt(960 ** 2 + 160 * (x + 40))) / 80 : (x - 960) / 1000
  const y = left ? 42 + 436 * t - 542 * t ** 2 : -64 + 648 * t - 545 * t ** 2
  const slope = left ? (436 - 1084 * t) / (960 + 80 * t) : (648 - 1090 * t) / 1000
  return { x, y, rise: slope * 220 * 1920 / 180 }
})
const accents = [
  { shape: 'star', x: '17%', y: '31%', size: 72, turn: '-12deg' },
  { shape: 'star', x: '86%', y: '39%', size: 88, turn: '17deg' },
  { shape: 'sparkle', x: '5%', y: '65%', size: 48 },
  { shape: 'sparkle', x: '95%', y: '61%', size: 72 },
  { shape: 'sparkle', x: '24%', y: '92%', size: 40 },
  { shape: 'sparkle', x: '76%', y: '94%', size: 44 },
  { shape: 'star', x: '8%', y: '45%', size: 60, turn: '-28deg' },
  { shape: 'star', x: '91%', y: '18%', size: 64, turn: '32deg' },
  { shape: 'sparkle', x: '34%', y: '17%', size: 44 },
  { shape: 'sparkle', x: '68%', y: '23%', size: 36 },
  { shape: 'sparkle', x: '39%', y: '88%', size: 40 },
  { shape: 'sparkle', x: '63%', y: '89%', size: 44 },
]
const dots = [
  { x: '5%', y: '24%', size: 15 },
  { x: '18%', y: '57%', size: 12 },
  { x: '95%', y: '30%', size: 15 },
  { x: '84%', y: '73%', size: 12 },
]

const illustrationUrl = (file) => (
  `${import.meta.env.BASE_URL}illustrations/festive/${file}.svg`
)

/** String lights stay above the winner backdrop in their own viewport layer. */
export function ChristmasLights({ hidden = false }) {
  const rootRef = useRef(null)
  useFestiveAccentMotion(rootRef, !hidden)

  return <div ref={rootRef} className="christmas-lights-layer" aria-hidden="true" hidden={hidden}>
    <div className="christmas-string-lights">
      <svg className="christmas-light-cable" viewBox="0 0 1920 180" preserveAspectRatio="none">
        <path d="M-40 42Q440 260 960 -64Q1460 260 1960 39"
          fill="none" stroke="#654c38" vectorEffect="non-scaling-stroke" />
      </svg>
      {flags.map(({ x, y, rise }) => <img key={x} className="christmas-light-flag"
        src={`${import.meta.env.BASE_URL}illustrations/opening/vizcom-christmas-emblem.png`}
        width={1254} height={1254} alt="" draggable={false}
        style={{ '--flag-x': `${x / 1920 * 100}%`, '--flag-y': `${y / 180 * 100}%`, '--flag-rise': rise }} />)}
      {lights.map(([x, y]) => <img key={x} className="christmas-light-bulb"
        src={illustrationUrl('light-bulb')} alt="" draggable={false}
        style={{ '--light-x': `${x / 1920 * 100}%`, '--light-y': `${y / 180 * 100}%` }} />)}
    </div>
  </div>
}

/** Fixed PNG presents share the decoration layer with transparent SVG accents. */
export function ChristmasCorners({ hidden = false }) {
  const rootRef = useRef(null)
  useFestiveAccentMotion(rootRef, !hidden)

  return <div ref={rootRef} className="christmas-corners" aria-hidden="true" hidden={hidden}>
    {accents.map(({ shape, x, y, size, turn = '0deg' }, index) => <img key={`accent-${index}`}
      className="christmas-corner-accent" src={illustrationUrl(shape)} alt="" draggable={false}
      style={{ '--accent-x': x, '--accent-y': y, '--accent-size': size, '--accent-turn': turn }} />)}
    {dots.map(({ x, y, size }, index) => <span key={`dot-${index}`}
      className="christmas-corner-dot"
      style={{ '--accent-x': x, '--accent-y': y, '--accent-size': size }} />)}
    {bottomCorners.map((side) => <div key={side}
      className={`christmas-present-group christmas-present-group--${side}`}
      data-present-count={fixedPresentLayout[side].length}>
      {fixedPresentLayout[side].map(({ slot, asset, width, height, baselineOffset = 0 }) => <img key={slot}
        className={`christmas-present christmas-present--${slot}`} data-present-slot={slot}
        src={`${import.meta.env.BASE_URL}illustrations/presents/${asset}`}
        style={{ '--present-baseline-offset': `${baselineOffset}%` }}
        width={width} height={height} alt="" draggable={false} decoding="async" />)}
    </div>)}
  </div>
}

