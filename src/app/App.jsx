import { useCallback, useRef, useState } from 'react'
import { grandPrize, prizes } from '../data/prizes.js'
import { grandWinnerBackgroundUrl } from '../data/grandWinnerArtwork.js'
import { holdingPhotos } from '../data/photos.js'
import { ChristmasCorners, ChristmasLights } from '../components/ChristmasCorners.jsx'
import { PrizeBackdrop } from '../components/PrizeBackdrop.jsx'
import { WinnerBackdrop } from '../components/WinnerBackdrop.jsx'
import { ImageSpotlight } from '../components/ImageSpotlight.jsx'
import { IntroSlide } from '../features/draw/components/IntroSlide.jsx'
import { CelebrationTitleSlide } from '../features/draw/components/CelebrationTitleSlide.jsx'
import { AiShowcaseSlide } from '../features/draw/components/AiShowcaseSlide.jsx'
import { CinemaVideoSlide } from '../features/draw/components/CinemaVideoSlide.jsx'
import { IntermissionSlide } from '../features/draw/components/IntermissionSlide.jsx'
import { ThankYouSlide, thankYouArtworkUrl } from '../features/draw/components/ThankYouSlide.jsx'
import { PrizeSlide } from '../features/draw/components/PrizeSlide.jsx'
import { FinaleChoicesSlide } from '../features/finale/components/FinaleChoicesSlide.jsx'
import { FinaleResultsSlide } from '../features/finale/components/FinaleResultsSlide.jsx'
import { FinaleOfferSlide } from '../features/finale/components/FinaleOfferSlide.jsx'
import { LetsBeginSlide } from '../features/finale/components/LetsBeginSlide.jsx'
import { GameTitleSlide } from '../features/finale/components/GameTitleSlide.jsx'
import { DecisionOutcomeSlide } from '../features/finale/components/DecisionOutcomeSlide.jsx'
import { TakeItOutcomeSlide } from '../features/finale/components/TakeItOutcomeSlide.jsx'
import { EligibilityRulesSlide } from '../features/finale/components/EligibilityRulesSlide.jsx'
import { PrizeGallerySlide } from '../features/finale/components/PrizeGallerySlide.jsx'
import { JohnLoopSlide } from '../features/finale/components/JohnLoopSlide.jsx'
import { AiCompetitionWinnerSlide } from '../features/finale/components/AiCompetitionWinnerSlide.jsx'
import { WinnerDecisionSlide } from '../features/finale/components/WinnerDecisionSlide.jsx'
import { PrizeLayoutReference } from '../features/finale/components/PrizeLayoutReference.jsx'
import { HoldingScreen } from '../features/holding/components/HoldingScreen.jsx'
import { useDraw } from '../features/draw/hooks/useDraw.js'
import { usePresentationKeyboard } from '../features/draw/hooks/usePresentationKeyboard.js'
import { useSlideLayout } from '../features/draw/hooks/useSlideLayout.js'
import { useSlideMotion } from '../features/draw/hooks/useSlideMotion.js'
import { useRibbonEntranceMotion } from '../features/finale/hooks/useRibbonEntranceMotion.js'
import { PRIZE_IMAGE_DELAY_SECONDS, PRIZE_TEXT_DELAY_SECONDS } from '../features/draw/hooks/slideMotionTiming.js'
import { usePrizeBorderMotion } from '../features/draw/hooks/usePrizeBorderMotion.js'
import { usePrizeSpotlightMotion } from '../features/draw/hooks/usePrizeSpotlightMotion.js'
import { useWinnerSpotlightMotion } from '../features/draw/hooks/useWinnerSpotlightMotion.js'
import { useAutoTextReveal } from '../features/draw/hooks/useAutoTextReveal.js'
import { useIntermissionHolding } from '../features/draw/hooks/useIntermissionHolding.js'
import { useIntermissionCountdown } from '../features/draw/hooks/useIntermissionCountdown.js'
import { useFinaleOfferMotion } from '../features/finale/hooks/useFinaleOfferMotion.js'
import { useDecisionTimer } from '../features/finale/hooks/useDecisionTimer.js'
import { TestModeSidebar } from '../features/test-mode/components/TestModeSidebar.jsx'
import { useTestMode } from '../features/test-mode/hooks/useTestMode.js'
import { usePresentationAudio } from '../features/draw/hooks/usePresentationAudio.js'

const grandPrizeBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/grand-prize-theatre-4k.webp`
const cinemaBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/cinema-options/emerald-cinema.png`
const aiShowcaseBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/grand-prize-contenders/02-grand-prize-gallery.png`
const fastSevenBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/fast-seven-curtains.png`
const decisionVaultBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/decision-christmas-vault.png`
const takeItBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/take-it-christmas-lounge.png`
const riskItBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/risk-it-christmas-vault.png`
const letsBeginBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/lets-begin-av-stage.png`
const aiAwardBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/ai-competition-av-stage.png`
const resultsCelebrationBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/finale-winners-celebration.png`
const contendersBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/grand-prize-contenders/01-finalists-stage.png`
const intermissionBackgroundUrl = `${import.meta.env.BASE_URL}illustrations/intermission/break-party-background-management.png`
const johnChristmasBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/under-the-christmas-tree-fireplace.png`
const johnChristmasPortraitBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/under-the-christmas-tree-fireplace-portrait.png`

export default function App() {
  const draw = useDraw()
  const testMode = useTestMode()
  const { state, dispatch, slide, winner, winnerStatus, winnerSpotlight, winnerCelebration, entries, returnedPrizes, isComplete, dialogSlide, validation, decision } = draw
  const presentationAudio = usePresentationAudio({ state, slide, decision })
  const breakRemainingMs = useIntermissionCountdown({ state, slide, dispatch })
  const presentationKey = `${slide.id}:${winnerCelebration ? 'celebration' : 'draw'}`
  const stageRef = useRef(null)
  const [imageSpotlight, setImageSpotlight] = useState(null)
  // A draw change closes inspection and cannot reopen an old image on revisit.
  const activeImageSpotlight = imageSpotlight?.drawState === state ? imageSpotlight : null
  const closeImageSpotlight = useCallback(() => setImageSpotlight(null), [])
  const canExpandImage = !state.holdingMode && !state.winnerEntryPending &&
    !state.winnerDockPending && !state.winnerReveal
  const expandPrize = canExpandImage ? (source) => setImageSpotlight({
    kind: 'prize', source, prize: ['offer', 'mystery'].includes(slide.type) ? grandPrize : slide, drawState: state,
  }) : undefined
  const expandWinner = canExpandImage && winnerStatus === 'keep' ? (source) => setImageSpotlight({
    kind: 'winner', source, number: winner, drawState: state,
  }) : undefined
  const prizeSpotlight = slide.type === 'prize' && state.beat === 2 && !winner && !dialogSlide && !state.winnerEntryPending
  usePresentationKeyboard({ state, slide, dispatch })
  useSlideLayout(stageRef, { slideId: presentationKey, beat: state.beat, holding: state.holdingMode,
    dialog: state.dialog, testMode, winnerSpotlight, winnerDocking: Boolean(state.winnerDockPending) })
  useSlideMotion(stageRef, { slideId: presentationKey, holding: state.holdingMode })
  useRibbonEntranceMotion(stageRef, { slideId: presentationKey, holding: Boolean(state.holdingMode) })
  useFinaleOfferMotion(stageRef, { slide, state })
  useDecisionTimer({ state, slide, dispatch })
  usePrizeBorderMotion(stageRef, { slideId: presentationKey, holding: state.holdingMode })
  useAutoTextReveal({ slide, state, dispatch })
  useIntermissionHolding({ slide, state, dispatch })
  const finishPrizeDock = useCallback(() => {
    if (state.winnerEntryPending) {
      dispatch({ type: 'COMPLETE_WINNER_ENTRY', expectedTransition: state.winnerEntryPending })
    }
  }, [dispatch, state.winnerEntryPending])
  usePrizeSpotlightMotion(stageRef, {
    slideId: presentationKey,
    spotlight: prizeSpotlight,
    transition: state.winnerEntryPending,
    holding: state.holdingMode,
    onReady: finishPrizeDock,
  })
  const finishWinnerDock = useCallback(() => {
    if (state.winnerDockPending) {
      dispatch({ type: 'COMPLETE_WINNER_DOCK', expectedTransition: state.winnerDockPending })
    }
  }, [dispatch, state.winnerDockPending])
  useWinnerSpotlightMotion(stageRef, {
    slideId: presentationKey,
    spotlight: winnerSpotlight,
    transition: state.winnerDockPending,
    holding: state.holdingMode,
    onReady: finishWinnerDock,
  })

  const next = () => dispatch({ type: 'NEXT', hasPhotos: holdingPhotos.length > 0 })
  const completeWinnerNumber = useCallback(() => {
    if (state.winnerReveal) dispatch({ type: 'ANNOUNCE_WINNER', expectedReveal: state.winnerReveal })
  }, [dispatch, state.winnerReveal])
  const winnerEntry = dialogSlide?.id === slide.id ? {
    slide: dialogSlide,
    audio: presentationAudio,
    value: state.input,
    validation,
    interactive: !testMode,
    settling: Boolean(state.winnerReveal),
    onChange: (value) => dispatch({ type: 'CHANGE_INPUT', value }),
    onSubmit: () => dispatch({ type: 'START_WINNER_REVEAL' }),
    onSettled: completeWinnerNumber,
    onClose: () => dispatch({ type: 'CLOSE_WINNER' }),
    onBack: () => dispatch({ type: 'BACK' }),
  } : null
  const freshWinner = state.freshWinnerReveal?.slideId === slide.id && state.freshWinnerReveal.number === winner
  const winnerRevealed = slide.type === 'prize' && !winnerCelebration && Boolean(winner) && state.beat >= 3 &&
    !winnerEntry && !state.holdingMode
  const summerSlide = winnerCelebration || ['game-title', 'mystery', 'lets-begin', 'rules', 'gallery', 'john-intro', 'john-giveaway', 'ai-award', 'decision', 'outcome'].includes(slide.type)
  const celebrationSlide = slide.type === 'celebration'
  const aiShowcaseSlide = slide.type === 'ai-showcase'
  const aiShowcaseBackground = aiShowcaseSlide && !state.holdingMode
  const videoSlide = slide.type === 'video'
  const cinemaBackground = videoSlide && !state.holdingMode
  const grandPrizeDraw = slide.presentation === 'grand-prize-offer' && !winnerCelebration
  const theatreBackground = (['offer', 'mystery'].includes(slide.type) || grandPrizeDraw) && !state.holdingMode
  const johnChristmasBackground = ['john-intro', 'john-giveaway'].includes(slide.type) && !state.holdingMode
  const fastSevenPrizeBackground = slide.type === 'prize' && !slide.isGrand && !winnerCelebration && !state.holdingMode
  const fastSevenBackground = (['game-title', 'gallery'].includes(slide.type) || fastSevenPrizeBackground) && !state.holdingMode
  const vaultDecisionBackground = slide.type === 'decision' && !decision?.confirmed && !state.holdingMode
  const grandWinnerBackground = winnerCelebration && slide.isGrand && !state.holdingMode
  const takeItBackground = ((winnerCelebration && !slide.isGrand) || (slide.type === 'outcome' && decision?.choice === 'keep')) && !state.holdingMode
  const riskItBackground = slide.type === 'outcome' && decision?.choice === 'enter' && !state.holdingMode
  const letsBeginBackground = slide.type === 'lets-begin' && !state.holdingMode
  const contendersStageBackground = slide.type === 'choices' && !state.holdingMode
  const intermissionBackground = slide.id === 'intermission' && !state.holdingMode
  const thankYouBackground = slide.type === 'thank-you' && !state.holdingMode
  const aiAwardBackground = slide.type === 'ai-award' && !state.holdingMode
  const resultsCelebrationBackground = slide.type === 'results' && !state.holdingMode
  let slideBackgroundUrl
  if (cinemaBackground) slideBackgroundUrl = cinemaBackgroundUrl
  else if (aiShowcaseBackground) slideBackgroundUrl = aiShowcaseBackgroundUrl
  else if (theatreBackground) slideBackgroundUrl = grandPrizeBackgroundUrl
  else if (johnChristmasBackground) slideBackgroundUrl = johnChristmasBackgroundUrl
  else if (fastSevenBackground) slideBackgroundUrl = fastSevenBackgroundUrl
  else if (vaultDecisionBackground) slideBackgroundUrl = decisionVaultBackgroundUrl
  else if (grandWinnerBackground) slideBackgroundUrl = grandWinnerBackgroundUrl
  else if (takeItBackground) slideBackgroundUrl = takeItBackgroundUrl
  else if (riskItBackground) slideBackgroundUrl = riskItBackgroundUrl
  else if (letsBeginBackground) slideBackgroundUrl = letsBeginBackgroundUrl
  else if (contendersStageBackground) slideBackgroundUrl = contendersBackgroundUrl
  else if (intermissionBackground) slideBackgroundUrl = intermissionBackgroundUrl
  else if (thankYouBackground) slideBackgroundUrl = thankYouArtworkUrl
  else if (aiAwardBackground) slideBackgroundUrl = aiAwardBackgroundUrl
  else if (resultsCelebrationBackground) slideBackgroundUrl = resultsCelebrationBackgroundUrl
  const prizeHighlighted = !state.holdingMode && (
    (slide.type === 'prize' && !winnerCelebration && (state.beat >= 2 || Boolean(winnerEntry))) ||
    (slide.type === 'offer' && state.beat >= 1)
  )
  let content
  switch (slide.type) {
    case 'celebration': content = <CelebrationTitleSlide slide={slide} holding={Boolean(state.holdingMode)} />; break
    case 'ai-showcase': content = <AiShowcaseSlide slide={slide} />; break
    case 'video': content = <CinemaVideoSlide slide={slide} holding={Boolean(state.holdingMode)} />; break
    case 'thank-you': content = <ThankYouSlide slide={slide} />; break
    case 'game-title': content = <GameTitleSlide slide={slide} beat={state.beat} />; break
    case 'lets-begin': content = <LetsBeginSlide slide={slide} beat={state.beat} />; break
    case 'rules': content = <EligibilityRulesSlide slide={slide} beat={state.beat} />; break
    case 'gallery': content = <PrizeGallerySlide slide={slide} beat={state.beat} prizes={prizes} />; break
    case 'john-giveaway': content = <JohnLoopSlide slide={slide} beat={state.beat} holding={Boolean(state.holdingMode)} />; break
    case 'ai-award': content = <AiCompetitionWinnerSlide slide={slide} holding={Boolean(state.holdingMode)} />; break
    case 'decision':
      content = decision && <WinnerDecisionSlide slide={slide} prize={decision.prize} number={decision.number}
        decision={decision} holding={Boolean(state.holdingMode)}
        onEntryImpact={() => presentationAudio.slamEntry(`${decision.prizeId}:${decision.number}`)}
        onCommit={(choice) => dispatch({ type: 'COMMIT_DECISION', choice })} onContinue={next} />
      break
    case 'outcome':
      content = decision && <DecisionOutcomeSlide slide={slide} decision={decision}
        onEntryImpact={() => presentationAudio.slamEntry(`${decision.prizeId}:${decision.number}`)}
        holding={Boolean(state.holdingMode)} onContinue={next} />
      break
    case 'prize':
      content = winnerCelebration ? <TakeItOutcomeSlide slide={slide} prize={slide} number={winner} holding={Boolean(state.holdingMode)} />
        : <PrizeSlide slide={slide} beat={state.beat} winner={winner} winnerStatus={winnerStatus}
        entry={winnerEntry} decision={decision}
        onExpandPrize={expandPrize} onExpandWinner={expandWinner}
        prizeTextDelay={prizeSpotlight ? PRIZE_TEXT_DELAY_SECONDS : 0}
        prizePhotoDelay={prizeSpotlight ? PRIZE_IMAGE_DELAY_SECONDS : 0}
        winnerPhotoDelay={freshWinner ? 2 : 0}
        redrawPosition={returnedPrizes.findIndex((prize) => prize.id === slide.redrawOf) + 1}
        redrawCount={returnedPrizes.length} />
      break
    case 'offer': content = <FinaleOfferSlide slide={slide} beat={state.beat} onExpandPrize={expandPrize} />; break
    case 'choices':
      content = <FinaleChoicesSlide prizes={prizes} winners={state.winners} snapshot={state.finale}
        entries={entries} returnedPrizes={returnedPrizes}
        message={state.choiceMessage} />
      break
    case 'results':
      content = <FinaleResultsSlide prizes={prizes} winners={state.winners} snapshot={state.finale}
        entries={entries} isComplete={isComplete} holding={Boolean(state.holdingMode)} />
      break
    default: content = slide.id === 'intermission'
      ? <IntermissionSlide slide={slide} beat={state.beat} remainingMs={breakRemainingMs} />
      : <IntroSlide slide={slide} beat={state.beat} />
  }

  return <div className={`presentation-app${testMode ? ' test-mode' : ''}${celebrationSlide && !state.holdingMode ? ' celebration-background' : ''}${cinemaBackground ? ' cinema-background' : ''}${aiShowcaseBackground ? ' ai-showcase-background' : ''}${winnerRevealed ? ' winner-revealed' : ''}${prizeHighlighted ? ' prize-highlighted' : ''}${theatreBackground ? ' grand-prize-background' : ''}${johnChristmasBackground ? ' john-christmas-background' : ''}${fastSevenBackground ? ' fast-seven-background' : ''}${fastSevenPrizeBackground ? ' fast-seven-prize-background' : ''}${vaultDecisionBackground ? ' vault-decision-background' : ''}${grandWinnerBackground ? ' grand-winner-background' : ''}${takeItBackground ? ' take-it-background' : ''}${riskItBackground ? ' risk-it-background' : ''}${letsBeginBackground ? ' lets-begin-background' : ''}${contendersStageBackground ? ' contenders-stage-background' : ''}${thankYouBackground ? ' thank-you-background' : ''}${aiAwardBackground ? ' ai-award-background' : ''}${resultsCelebrationBackground ? ' finale-results-background' : ''}${summerSlide ? ' summer-presentation' : ''}`}>
    {!celebrationSlide && <PrizeBackdrop visible={prizeHighlighted} image={slideBackgroundUrl}
      mobileImage={johnChristmasBackground ? johnChristmasPortraitBackgroundUrl : undefined} />}
    {slide.type === 'prize' && !winnerCelebration && <WinnerBackdrop key={slide.id} number={winner} visible={winnerRevealed}
      celebrate={winnerStatus === 'keep'} />}
    {!celebrationSlide && !videoSlide && !aiShowcaseSlide && <ChristmasCorners hidden={Boolean(state.holdingMode) || winnerRevealed || theatreBackground || summerSlide || fastSevenPrizeBackground || contendersStageBackground || intermissionBackground || thankYouBackground || resultsCelebrationBackground} />}
    {!celebrationSlide && !videoSlide && !aiShowcaseSlide && <ChristmasLights hidden={Boolean(state.holdingMode) || theatreBackground || summerSlide || fastSevenPrizeBackground || contendersStageBackground || intermissionBackground || thankYouBackground || resultsCelebrationBackground} />}
    <main ref={stageRef} className="stage" aria-label="Vizcom Christmas - The Fast 7: Risk It or Take It"
      tabIndex={-1} hidden={Boolean(state.holdingMode)} aria-hidden={Boolean(state.holdingMode)}>
      <section key={presentationKey} id={slide.id}
        className={`view active${celebrationSlide ? ' celebration-view' : ''}${videoSlide ? ' cinema-view' : ''}${aiShowcaseSlide ? ' ai-showcase-view' : ''}${slide.intro && state.beat === 0 && !winnerEntry ? ' intro-only' : ''}${slide.type === 'prize' && !winnerCelebration ? ` prize-round ${slide.theme}` : ''}${grandPrizeDraw ? ' grand-prize-draw' : ''}${winnerSpotlight && !winnerCelebration ? ' winner-spotlight' : ''}${state.winnerDockPending ? ' winner-docking' : ''}${slide.type === 'offer' ? ' finale-offer' : ''}${summerSlide ? ` summer-view summer-${winnerCelebration ? 'outcome' : slide.type}` : ''}${['choices', 'results'].includes(slide.type) ? ' finale-view' : ''}`}
        data-redraw-of={slide.redrawOf}
        aria-label={slide.redrawOf && !winnerCelebration ? `Redraw: ${slide.name}` : undefined}
        aria-labelledby={slide.redrawOf && !winnerCelebration ? undefined : `${slide.id}-${slide.intro && !winnerCelebration && !grandPrizeDraw ? 'intro' : 'heading'}`}>
        {content}
      </section>
      {slide.type === 'offer' && <PrizeLayoutReference />}
    </main>
    {state.holdingMode && <HoldingScreen key={state.holdingMode} mode={state.holdingMode}
      intermissionSlide={slide.id === 'intermission' && state.holdingMode === 'placeholders' ? slide : undefined}
      remainingMs={breakRemainingMs}
      textHidden={state.textHidden} onResume={() => dispatch({ type: 'RESUME' })} onNext={next} />}
    {state.message && !state.holdingMode && !state.dialog && <p className="hint" role="status">{state.message}</p>}
    {testMode && <TestModeSidebar draw={draw} onAction={dispatch} />}
    {activeImageSpotlight && <ImageSpotlight image={activeImageSpotlight} onClose={closeImageSpotlight} />}
  </div>
}
