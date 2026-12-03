import { useId } from 'react'
import { winnerSlotArtworkUrl } from '../../../data/winnerSlotArtwork.js'
import { DIGITS, FINAL_SYMBOL, SYMBOLS } from '../model/winnerNumberSlots.js'

const EXPOSURE_COUNT = 20
const exposures = Array.from({ length: EXPOSURE_COUNT }, (_, index) => index / (EXPOSURE_COUNT - 1))
const reelSymbols = [
  // A trailing exposure can cross the loop's zero row; continue with the prior 9.
  { symbol: DIGITS.at(-1), row: -1 },
  ...SYMBOLS.map((symbol, row) => ({ symbol, row })),
]

/** Reuse one artwork strip for twenty low-opacity snapshots of a moving reel. */
export function WinnerSlotReel() {
  const stripId = `winner-reel-${useId()}`

  return <span className="winner-slot-window">
    <span className="winner-slot-track" data-winner-slot-track="">
      <svg className="winner-slot-exposures" viewBox="0 0 64 100" aria-hidden="true" focusable="false">
        <defs>
          <g id={stripId}>
            {reelSymbols.map(({ symbol, row }) => symbol === FINAL_SYMBOL
              ? <image key={row} href={winnerSlotArtworkUrl} x="-8" y={row * 100 + 10}
                width="80" height="80" preserveAspectRatio="xMidYMid meet" />
              : <text key={row} x="32" y={(row + 0.5) * 100} className="winner-slot-symbol">
                {symbol}
              </text>)}
          </g>
        </defs>
        {exposures.map((lag, index) => <use key={index} href={`#${stripId}`}
          className={`winner-slot-exposure${index === 0 ? ' is-current' : ''}`}
          style={{ '--slot-exposure-lag': lag }} />)}
      </svg>
    </span>
  </span>
}
