// Deterministic positions keep both Grand Prize appearances visually identical.
const motes = [
  [12, 63, 7], [19, 29, 5], [25, 77, 6], [29, 42, 4], [34, 19, 5], [39, 63, 4],
  [43, 84, 7], [47, 31, 4], [52, 11, 5], [57, 73, 6], [61, 42, 4], [66, 84, 5],
  [70, 23, 7], [74, 60, 4], [80, 39, 6], [85, 75, 5], [90, 48, 4], [15, 87, 4],
]

/** Decorative layers stay outside the measured title and prize layout. */
export function GrandPrizeAtmosphere() {
  return <div className="grand-prize-atmosphere" aria-hidden="true">
    <span className="grand-prize-intro-beam grand-prize-intro-beam--left" />
    <span className="grand-prize-intro-beam grand-prize-intro-beam--right" />
    <div className="grand-prize-dust">
      {motes.map(([left, top, size], index) => <i key={index} className="grand-prize-dust-mote"
        style={{ left: `${left}%`, top: `${top}%`, '--dust-size': `${size}px` }} />)}
    </div>
  </div>
}
