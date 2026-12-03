import { WinnerPortrait } from './WinnerPortrait.jsx'
import { WinnerSparks } from './WinnerSparks.jsx'

/** Decorative copy of the revealed portrait, independent of the scaled canvas. */
export function WinnerBackdrop({ number, visible, celebrate = true }) {
  return <div className={`winner-backdrop${visible ? ' is-visible' : ''}`} aria-hidden="true">
    {number && <WinnerPortrait number={number} className="winner-backdrop-photo" draggable={false} />}
    <div className="winner-backdrop-shade" />
    {visible && celebrate && <WinnerSparks active={visible} />}
  </div>
}
