import React, { useCallback, useReducer, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import '/src/styles/index.css'
import '/src/styles/grand-prize-offer.css'
import { slides } from '/src/data/slides.js'
import { prizes } from '/src/data/prizes.js'
import { grandWinnerBackgroundUrl } from '/src/data/grandWinnerArtwork.js'
import { createDrawState, drawReducer, getDrawView } from '/src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from '/tests/helpers/decisionFixtures.js'
import { PrizeSlide } from '/src/features/draw/components/PrizeSlide.jsx'
import { FinaleOfferSlide } from '/src/features/finale/components/FinaleOfferSlide.jsx'
import { TakeItOutcomeSlide } from '/src/features/finale/components/TakeItOutcomeSlide.jsx'
import { PrizeLayoutReference } from '/src/features/finale/components/PrizeLayoutReference.jsx'
import { PrizeBackdrop } from '/src/components/PrizeBackdrop.jsx'
import { useSlideLayout } from '/src/features/draw/hooks/useSlideLayout.js'
import { useSlideMotion } from '/src/features/draw/hooks/useSlideMotion.js'
import { usePrizeSpotlightMotion } from '/src/features/draw/hooks/usePrizeSpotlightMotion.js'
import { usePrizeBorderMotion } from '/src/features/draw/hooks/usePrizeBorderMotion.js'
import { useFinaleOfferMotion } from '/src/features/finale/hooks/useFinaleOfferMotion.js'
import { usePresentationKeyboard } from '/src/features/draw/hooks/usePresentationKeyboard.js'

const winners = Object.fromEntries(prizes.map(({ id }, index) => [id, String(index + 1).padStart(2, '0')]))
function initialState(id = 'finale-grand') {
  return { ...createDrawState(confirmedSavedDraw(winners, { amazon: '01', 'rm-williams': '02' }, {
    replacements: { amazon: '12', 'rm-williams': '13' }, locked: true,
  })), slideIndex: slides.findIndex((slide) => slide.id === id), beat: id === 'finale-grand' ? 2 : 0 }
}

function Preview() {
  const [state, dispatch] = useReducer((state, action) => action.type === 'LOAD'
    ? initialState(action.id) : drawReducer(state, action), undefined, initialState)
  const { slide, winner, winnerStatus, winnerCelebration, dialogSlide, validation } = getDrawView(state)
  const stageRef = useRef(null)
  const slideKey = `${slide.id}:${winnerCelebration ? 'celebration' : 'draw'}`
  const spotlight = slide.type === 'prize' && state.beat === 2 && !winner && !state.dialog && !state.winnerEntryPending
  const onReady = useCallback(() => dispatch({ type: 'COMPLETE_WINNER_ENTRY', expectedTransition: state.winnerEntryPending }), [state.winnerEntryPending])
  usePresentationKeyboard({ state, slide, dispatch })
  useSlideLayout(stageRef, { slideId: slideKey, beat: state.beat, holding: state.holdingMode, dialog: state.dialog })
  useSlideMotion(stageRef, { slideId: slideKey, holding: state.holdingMode })
  useFinaleOfferMotion(stageRef, { slide, state })
  usePrizeSpotlightMotion(stageRef, { slideId: slideKey, spotlight, transition: state.winnerEntryPending, holding: state.holdingMode, onReady })
  usePrizeBorderMotion(stageRef, { slideId: slideKey, holding: state.holdingMode })
  const entry = dialogSlide ? {
    slide: dialogSlide, value: state.input, validation, settling: Boolean(state.winnerReveal),
    onChange: (value) => dispatch({ type: 'CHANGE_INPUT', value }),
    onSubmit: () => dispatch({ type: 'START_WINNER_REVEAL' }),
    onSettled: () => dispatch({ type: 'ANNOUNCE_WINNER', expectedReveal: state.winnerReveal }),
    onClose: () => dispatch({ type: 'CLOSE_WINNER' }), onBack: () => dispatch({ type: 'BACK' }),
  } : null
  const offer = slide.type === 'offer'
  const grandDraw = slide.presentation === 'grand-prize-offer' && !winnerCelebration
  const background = winnerCelebration ? grandWinnerBackgroundUrl : '/backgrounds/grand-prize-theatre-4k.webp'
  return <>
    <aside style={{ position: 'fixed', top: 8, left: 8, zIndex: 100, display: 'flex', gap: 8 }}>
      <button onClick={() => dispatch({ type: 'LOAD', id: 'finale-grand' })}>Reset final draw</button>
      <button onClick={() => dispatch({ type: 'LOAD', id: 'mystery-grand-prize' })}>Opening reveal</button>
      <button onClick={() => dispatch({ type: 'BACK' })}>Back</button>
      <button onClick={() => dispatch({ type: 'NEXT' })}>Next</button>
      <span style={{ color: 'white', background: '#22151d', padding: '2px 8px' }}>Preview only · Eligible: 01, 02 · {slide.id}</span>
    </aside>
    <div className={`presentation-app${winnerCelebration ? ' grand-winner-background summer-presentation' : ' grand-prize-background'}${spotlight || entry ? ' prize-highlighted' : ''}`}>
      <PrizeBackdrop visible={spotlight || Boolean(entry) || (offer && state.beat >= 1)} image={background} />
      <main ref={stageRef} className="stage" tabIndex={-1} hidden={Boolean(state.holdingMode)}>
        <section key={slideKey} id={slide.id} aria-labelledby={`${slide.id}-heading`}
          className={`view active${offer ? ' finale-offer' : ''}${grandDraw ? ' prize-round prize-finale grand-prize-draw' : ''}${winnerCelebration ? ' summer-view summer-outcome' : ''}`}>
          {offer ? <FinaleOfferSlide slide={slide} beat={state.beat} /> : winnerCelebration
            ? <TakeItOutcomeSlide slide={slide} prize={slide} number={winner} holding={Boolean(state.holdingMode)} />
            : slide.type === 'prize' ? <PrizeSlide slide={slide} beat={state.beat} winner={winner} winnerStatus={winnerStatus} entry={entry} />
              : <p style={{ color: 'white' }}>Next slide: {slide.id}</p>}
        </section>
        {offer && <PrizeLayoutReference />}
      </main>
    </div>
  </>
}

createRoot(document.getElementById('root')).render(<Preview />)
