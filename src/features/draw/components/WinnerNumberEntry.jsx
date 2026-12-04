import { useLayoutEffect, useRef, useState } from 'react'
import { useWinnerNumberCounter } from '../hooks/useWinnerNumberCounter.js'
import { useWinnerInputSelected } from '../hooks/useWinnerInputSelected.js'
import { WinnerSlotReel } from './WinnerSlotReel.jsx'
import { winnerEntryKeyAction } from '../model/winnerEntryKeyAction.js'
import { winnerSlotDecorations } from '../../../data/winnerSlotArtwork.js'
import { winnerErrorArtworkFor } from '../model/winnerErrorArtwork.js'
import { winnerSuccessArtworkFor } from '../model/winnerSuccessArtwork.js'

function SlotChristmasArtwork({ errorArtwork, errorMessage, successArtwork }) {
  return <span className="winner-entry-artwork" aria-hidden="true">
    {errorArtwork && <span className="winner-entry-error-artwork" data-winner-error={errorArtwork.kind}>
      <img src={`${import.meta.env.BASE_URL}${errorArtwork.src}`} width={errorArtwork.width}
        height={errorArtwork.height} alt="" draggable="false" />
      {errorArtwork.fallback && <span className="winner-entry-error-bubble">{errorMessage}</span>}
    </span>}
    {successArtwork && <span className="winner-entry-success-artwork" data-winner-success={successArtwork.kind}>
      <img src={`${import.meta.env.BASE_URL}${successArtwork.src}`} width={successArtwork.width}
        height={successArtwork.height} alt="" draggable="false" />
    </span>}
    <img className="winner-entry-garland" {...winnerSlotDecorations.garland} alt="" draggable="false" />
    <img className="winner-entry-gifts" {...winnerSlotDecorations.gifts} alt="" draggable="false" />
    <span className="winner-entry-sparkle winner-entry-sparkle--left" />
    <span className="winner-entry-sparkle winner-entry-sparkle--upper-right" />
    <span className="winner-entry-sparkle winner-entry-sparkle--lower-right" />
  </span>
}

function NumberDisplay({ value, active, settling, audio, onSettled, onPreviewChange, onResume, errorArtwork, errorMessage, successArtwork, children }) {
  const displayRef = useRef(null)
  useWinnerNumberCounter(displayRef, value, { active, settling, audio, onComplete: onSettled, onPreviewChange })

  return <div className="winner-entry-number" data-number-phase={settling ? 'settling' : active ? 'ready' : 'inactive'}
    data-has-error={Boolean(errorArtwork)}
    data-has-success={Boolean(successArtwork)}
    onClick={(event) => { if (event.target === event.currentTarget) onResume() }}>
    {children}
    <SlotChristmasArtwork errorArtwork={errorArtwork} errorMessage={errorMessage} successArtwork={successArtwork} />
    {!active && !settling && <button type="button" className="winner-entry-resume" onClick={onResume}>
      <span className="winner-entry-resume-icon" aria-hidden="true">↵</span>
      Enter winning number
    </button>}
    <span ref={displayRef} className="winner-entry-digits winner-entry-counter winner-entry-slots"
      aria-hidden="true" hidden={!active && !settling}>
      <span className="winner-slot-placeholder" data-winner-slot-placeholder="" />
      {[0, 1].map((reel) => <WinnerSlotReel key={reel} />)}
    </span>
  </div>
}

/** Keep entry in the reserved winner frame until the host confirms the number. */
export function WinnerNumberEntry({
  slide, value, validation, audio, onChange, onSubmit, onClose, onBack, onSettled, settling = false, interactive = true,
}) {
  const inputRef = useRef(null)
  const inputSelected = useWinnerInputSelected()
  const [previewedValue, setPreviewedValue] = useState(null)
  const number = String(value ?? '')
  const invalid = number.trim().length > 0 && !validation?.ok
  const errorMessage = invalid ? validation?.message || 'Enter a valid winning number.' : ''
  const errorArtwork = !settling ? winnerErrorArtworkFor(errorMessage) : null
  const successArtwork = winnerSuccessArtworkFor({ slide, value: number, validation, previewedValue, settling })
  const counterActive = inputSelected || settling || invalid

  function resumeEntry() {
    const input = inputRef.current ?? document.querySelector('[data-winner-number-input]')
    input?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (!interactive) return
    let frame
    // GSAP exposes the parent after this child mounts. Select the field on its
    // first visible frame, rather than relying on a fixed number of RAF ticks.
    function focusWhenVisible() {
      const input = inputRef.current
      if (!input?.isConnected) return
      if (input.getClientRects().length && getComputedStyle(input).visibility === 'visible') {
        input.focus({ preventScroll: true })
        if (document.activeElement === input) {
          input.select()
          return
        }
      }
      frame = requestAnimationFrame(focusWhenVisible)
    }
    focusWhenVisible()
    return () => cancelAnimationFrame(frame)
  }, [interactive])

  if (!interactive) {
    return <div className="winner-number-entry" data-winner-entry="">
      <div className="winner-entry-content">
        <p id="winner-entry-label" className="visually-hidden">Winning number</p>
        <NumberDisplay value={number} active={counterActive} settling={settling} audio={audio} onSettled={onSettled} onResume={resumeEntry}
          onPreviewChange={setPreviewedValue} errorArtwork={errorArtwork} errorMessage={errorMessage} successArtwork={successArtwork}>
          <output className="winner-entry-digits winner-entry-value" aria-labelledby="winner-entry-label"
            aria-live="polite" aria-atomic="true">{number}</output>
        </NumberDisplay>
        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{errorMessage || successArtwork?.message}</p>
      </div>
    </div>
  }

  function handleSubmit(event) {
    event.preventDefault()
    event.stopPropagation()
    if (validation?.ok && !settling) onSubmit()
  }

  function handleKeyDown(event) {
    event.stopPropagation()
    const action = winnerEntryKeyAction(event)
    if (action) {
      event.preventDefault()
      if (action === 'BACK') onBack()
      else onClose()
    }
  }

  return <form className="winner-number-entry" data-winner-entry=""
    aria-label={`Winning number for ${slide.name}`} aria-busy={settling} noValidate onSubmit={handleSubmit}
    onKeyDown={handleKeyDown} onKeyUp={(event) => event.stopPropagation()}
    onClick={(event) => event.stopPropagation()}>
    <div className="winner-entry-content">
      <label id="winner-entry-label" className="visually-hidden" htmlFor="winner-number">Winning number</label>
      <NumberDisplay value={number} active={counterActive} settling={settling} audio={audio} onSettled={onSettled} onResume={resumeEntry}
        onPreviewChange={setPreviewedValue} errorArtwork={errorArtwork} errorMessage={errorMessage} successArtwork={successArtwork}>
        <input ref={inputRef} id="winner-number" name="winner-number" className="winner-entry-digits winner-entry-value"
          data-winner-number-input=""
          type="text" inputMode="numeric" autoComplete="off" maxLength={2}
          pattern="[0-9]{1,2}" aria-describedby="winner-entry-status" aria-invalid={invalid}
          value={number} onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, '').slice(0, 2))} />
      </NumberDisplay>
      <p id="winner-entry-status" className="winner-entry-status visually-hidden"
        role="status" aria-live="polite" aria-atomic="true" hidden={!inputSelected && !settling && !invalid}>
        {settling ? 'Revealing winner…' : invalid ? errorMessage : successArtwork ? `${successArtwork.message} Press enter to reveal.`
          : !inputSelected ? 'Select to enter the winning number' : number ? 'Press enter to reveal' : 'Enter the winning number'}
      </p>
    </div>
  </form>
}
