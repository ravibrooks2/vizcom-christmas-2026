import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Home, Image, RotateCcw, Shuffle, SkipForward, Trophy, Type } from 'lucide-react'
import { contestants } from '../../../data/contestants.js'
import { holdingPhotos } from '../../../data/photos.js'
import { prizes } from '../../../data/prizes.js'
import { winnerEntryKeyAction } from '../../draw/model/winnerEntryKeyAction.js'

function ControlButton({ icon: Icon, shortcut, children, className = '', ...props }) {
  return <button type="button" className={`test-control ${className}`} {...props}>
    <span className="test-control-label">{Icon && <Icon size={16} aria-hidden="true" />}{children}</span>
    {shortcut && <kbd>{shortcut}</kbd>}
  </button>
}

/** Presenter controls and a rehearsal that uses the ordinary draw rules. */
export function TestModeSidebar({ draw, onAction }) {
  const { state, slide, winner, dialogSlide, validation, isComplete, previewMode } = draw
  const inputRef = useRef(null)
  const busy = Boolean(state.dialog || state.holdingMode)
  const canContinueBreak = slide.id === 'intermission' && state.holdingMode === 'placeholders'
  const isOriginalLocked = !slide.redrawOf && !slide.isGrand &&
    (state.finale.locked || Boolean(state.finale.decisions?.[slide.id]))
  const isReplacementFinal = Boolean(slide.redrawOf && winner)
  const canEnterWinner = slide.type === 'prize' && !state.holdingMode && !isOriginalLocked && !isReplacementFinal
  const hasPhotos = holdingPhotos.length > 0
  const preview = validation?.ok ? contestants[validation.number]
    : state.input ? validation?.message : 'Enter the number drawn at the event.'

  useLayoutEffect(() => {
    if (state.dialog) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [state.dialog])

  const next = () => onAction({ type: 'NEXT', hasPhotos })

  return <aside className="test-sidebar" aria-labelledby="test-mode-heading" data-test-controls="">
    <header className="test-header">
      <h2 id="test-mode-heading">TEST MODE</h2>
      <p>Press <kbd>Shift + T</kbd> to exit</p>
    </header>

    <section className="test-section" aria-labelledby="test-preview-heading">
      <h3 id="test-preview-heading">Presentation preview</h3>
      <ControlButton icon={Shuffle} className="test-control-primary"
        onClick={() => onAction({ type: 'START_PREVIEW' })}>
        {previewMode ? 'Restart with new winners' : 'Start presentation preview'}
      </ControlButton>
      <p className="test-help" role="status">{previewMode
        ? 'Preview active. Hide these controls with Shift + T to present. Saved draw results are unchanged.'
        : 'Rehearse with random Fast 7 contestants. Make each decision, redraw returned prizes and finish the Grand Prize without changing saved results.'}</p>
      {previewMode && <ControlButton onClick={() => onAction({ type: 'STOP_PREVIEW' })}>
        Return to saved draw
      </ControlButton>}
    </section>

    <section className="test-section" aria-labelledby="test-navigation-heading">
      <h3 id="test-navigation-heading">Presentation</h3>
      <div className="test-control-grid">
        <ControlButton icon={ArrowLeft} shortcut="←" disabled={Boolean(state.holdingMode) || (state.slideIndex === 0 && state.beat === 0 && !state.dialog)}
          onClick={() => onAction({ type: 'BACK' })}>Back</ControlButton>
        <ControlButton icon={ArrowRight} shortcut="Space" className="test-control-primary"
          disabled={Boolean(state.dialog || (state.holdingMode && !canContinueBreak)) ||
            (slide.type === 'results' && (!isComplete || !hasPhotos))} onClick={next}>
          {slide.type === 'results' ? 'Photos' : 'Next'}
        </ControlButton>
      </div>
      <ControlButton icon={Home} shortcut="Home" disabled={busy}
        onClick={() => onAction({ type: 'HOME' })}>Opening slide</ControlButton>
      <ControlButton icon={SkipForward} shortcut="End" disabled={busy}
        onClick={() => onAction({ type: 'END' })}>Finale / next draw</ControlButton>
    </section>

    <section className="test-section" aria-labelledby="test-holding-heading">
      <h3 id="test-holding-heading">Holding screen</h3>
      <ControlButton icon={Image} shortcut="H" disabled={Boolean(state.dialog)}
        onClick={() => onAction({ type: 'TOGGLE_HOLDING' })}>{state.holdingMode ? 'Resume presentation' : 'Pause presentation'}</ControlButton>
      <ControlButton icon={Type} shortcut="T" disabled={!state.holdingMode || Boolean(state.dialog)}
        onClick={() => onAction({ type: 'TOGGLE_TEXT' })}>{state.textHidden ? 'Show slideshow text' : 'Hide slideshow text'}</ControlButton>
      <p className="test-help">Start event photos by advancing from completed results.</p>
    </section>

    <section className="test-section" aria-labelledby="test-winner-heading">
      <h3 id="test-winner-heading">Winner</h3>
      {dialogSlide ? <form className="test-winner-form" noValidate onKeyDown={(event) => {
        const type = winnerEntryKeyAction(event)
        if (type) {
          event.preventDefault()
          event.stopPropagation()
          onAction({ type })
        }
      }} onSubmit={(event) => {
        event.preventDefault()
        if (validation.ok && !state.winnerReveal) onAction({ type: 'START_WINNER_REVEAL' })
      }}>
        <label htmlFor="test-winner-number">Drawn number</label>
        <input ref={inputRef} id="test-winner-number" type="text" inputMode="numeric"
          data-winner-number-input=""
          autoComplete="off" pattern="[0-9]{1,2}" maxLength={2} value={state.input}
          aria-invalid={Boolean(state.input && !validation.ok)} aria-describedby="test-winner-preview"
          onChange={(event) => onAction({ type: 'CHANGE_INPUT', value: event.target.value })} />
        <p id="test-winner-preview" className={`test-winner-preview${state.input && !validation.ok ? ' test-error' : ''}`}
          role="status" aria-live="polite">{preview}</p>
        <button className="test-control test-control-primary" type="submit" disabled={!validation.ok || Boolean(state.winnerReveal)}>
          <span className="test-control-label"><Trophy size={16} aria-hidden="true" />{state.winnerReveal ? 'Revealing…' : 'Announce winner'}</span><kbd>Enter</kbd>
        </button>
        <div className="test-control-grid">
          <ControlButton onClick={() => onAction({ type: 'CLOSE_WINNER' })}>Cancel</ControlButton>
          <ControlButton disabled={!winner || (Boolean(dialogSlide.redrawOf) && Boolean(state.finale.grandWinner))}
            onClick={() => onAction({ type: 'CLEAR_WINNER' })}>Clear winner</ControlButton>
        </div>
      </form> : <>
        <ControlButton icon={Trophy} shortcut="W" disabled={!canEnterWinner}
          onClick={() => onAction({ type: 'OPEN_WINNER' })}>{isReplacementFinal ? 'Prize awarded' : winner ? 'Edit winner' : 'Enter winner'}</ControlButton>
        <p className="test-help">{winner ? `${contestants[winner]} · #${winner}`
          : slide.type !== 'prize' ? 'Available on prize slides.'
            : isOriginalLocked ? 'This contestant’s decision is final.' : 'No winner entered yet.'}</p>
        {isReplacementFinal && <p className="test-help">Redraw winners keep their prize. This award is final.</p>}
      </>}
    </section>

    <section className="test-section" aria-labelledby="test-finale-heading">
      <h3 id="test-finale-heading">Confirmed decisions</h3>
      <div className="test-choice-list">
        {prizes.map((prize, index) => {
          const number = state.winners[prize.id]
          const choice = state.finale.decisions?.[prize.id]?.choice
          return <div key={prize.id} className={`test-choice test-choice--readonly${choice === 'enter' ? ' is-entered' : ''}`}>
            <span>{index + 1}</span>
            <span><strong>{prize.name}</strong><span>{number ? contestants[number] : 'Awaiting winner'}</span></span>
            <span className="test-choice-state">{choice === 'enter' ? 'Risk it' : choice === 'keep' ? 'Taken' : choice === 'forfeit' ? 'Forfeited' : 'Pending'}</span>
          </div>
        })}
      </div>
      <p className="test-help">{state.choiceMessage || 'Decisions are final. During the countdown use K / 1 to TAKE IT or R / 2 to RISK IT.'}</p>
    </section>

    <section className="test-section test-reset-section" aria-labelledby="test-reset-heading">
      <h3 id="test-reset-heading">Start again</h3>
      <ControlButton icon={RotateCcw} shortcut="Ctrl + Alt + R" className="test-control-reset"
        onClick={() => onAction({ type: 'RESET' })}>{previewMode ? 'Clear preview draw' : 'Reset draw'}</ControlButton>
    </section>
  </aside>
}
