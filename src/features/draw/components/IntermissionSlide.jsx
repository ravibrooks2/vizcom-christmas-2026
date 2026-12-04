import { Reveal } from '../../../components/Reveal.jsx'
import { TextLines } from '../../../components/SlideText.jsx'
import { formatIntermissionCountdown, INTERMISSION_DURATION_MS } from '../model/intermissionCountdown.js'

const artworkUrl = `${import.meta.env.BASE_URL}illustrations/intermission/`

/** Foreground refreshments frame the live copy, keeping the centre readable. */
export function IntermissionDecorations({ includeBackground = false }) {
  return <div className="intermission-scene" aria-hidden="true">
    {includeBackground && <img className="intermission-background-image"
      src={`${artworkUrl}break-party-background-management.png`} width="1672" height="941" alt="" draggable="false" />}
    <div className="intermission-scene-shade" />
    <img className="intermission-food" src={`${artworkUrl}break-food-platter.png`}
      width="1536" height="1024" alt="" draggable="false" decoding="async" />
    <img className="intermission-drinks" src={`${artworkUrl}break-drinks.png`}
      width="1312" height="1199" alt="" draggable="false" decoding="async" />
    <span className="intermission-glint intermission-glint--one" />
    <span className="intermission-glint intermission-glint--two" />
    <span className="intermission-glint intermission-glint--three" />
  </div>
}

/** The slide and its automatic holding screen share the approved break copy. */
export function IntermissionMessage({ slide, beat = 2, idPrefix = slide.id, animated = true, remainingMs = INTERMISSION_DURATION_MS }) {
  const Heading = animated ? Reveal : 'h2'
  const Caption = animated ? Reveal : 'p'
  const seconds = Math.ceil(Math.max(0, remainingMs) / 1000)
  const minutes = Math.floor(seconds / 60)
  const complete = seconds === 0
  return <div className="intermission-message">
    {!complete && <p id={`${idPrefix}-intro`} className="intermission-invitation">
      <TextLines lines={slide.invitation} />
    </p>}
    <Heading {...(animated ? { as: 'h2', beat, at: 1 } : {})}
      id={`${idPrefix}-heading`} className="intermission-return">
      <span className="intermission-return-lead">{complete ? 'BREAK COMPLETE' : 'COME BACK IN'}</span>{' '}
      <span className="intermission-return-duration">
        {complete ? <span className="intermission-complete-copy"><TextLines lines={slide.caption} /></span> : <>
          <output className="intermission-return-number" role="timer" aria-live="off"
          aria-label={`${minutes} minutes ${seconds % 60} seconds remaining`}>
          {formatIntermissionCountdown(remainingMs)}
          </output>
          <span className="intermission-return-unit" aria-hidden="true">MINUTES : SECONDS</span>
        </>}
      </span>
    </Heading>
    <Caption {...(animated ? { as: 'p', beat, at: 2 } : {})}
      {...(complete ? { role: 'status' } : {})}
      className={`intermission-next${complete ? ' is-starting-soon' : ''}`}>
      {complete ? 'Starting soon' : <TextLines lines={slide.caption} />}
    </Caption>
  </div>
}

export function IntermissionSlide({ slide, beat, remainingMs }) {
  return <>
    <IntermissionDecorations />
    <div className="slide-content intermission-content">
      <IntermissionMessage slide={slide} beat={beat} remainingMs={remainingMs} />
    </div>
  </>
}
