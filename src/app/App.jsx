import { useCallback, useEffect, useRef, useState } from 'react'
import { grandPrize, prizes } from '../data/prizes.js'
import { grandWinnerBackgroundUrl, grandWinnerAssetUrls } from '../data/grandWinnerArtwork.js'
import { winnerSuccessArtworks, grandWinnerSuccessArtwork } from '../features/draw/model/winnerSuccessArtwork.js'
import { holdingPhotos } from '../data/photos.js'
import { winnerSlotArtworkUrl, winnerSlotDecorations } from '../data/winnerSlotArtwork.js'
import { ChristmasCorners, ChristmasLights } from '../components/ChristmasCorners.jsx'
import { PrizeBackdrop } from '../components/PrizeBackdrop.jsx'
import { WinnerBackdrop } from '../components/WinnerBackdrop.jsx'
import { ImageSpotlight } from '../components/ImageSpotlight.jsx'
import { IntroSlide } from '../features/draw/components/IntroSlide.jsx'
import { IntermissionSlide } from '../features/draw/components/IntermissionSlide.jsx'
import { ThankYouSlide, thankYouArtworkUrl } from '../features/draw/components/ThankYouSlide.jsx'
import { PrizeSlide } from '../features/draw/components/PrizeSlide.jsx'
import { FinaleChoicesSlide } from '../features/finale/components/FinaleChoicesSlide.jsx'
import { optInDecorations } from '../data/optInDecorations.js'
import { FinaleResultsSlide } from '../features/finale/components/FinaleResultsSlide.jsx'
import { FinaleOfferSlide } from '../features/finale/components/FinaleOfferSlide.jsx'
import { FinaleAnticipationSlide } from '../features/finale/components/FinaleAnticipationSlide.jsx'
import { LetsBeginSlide } from '../features/finale/components/LetsBeginSlide.jsx'
import { GameTitleSlide } from '../features/finale/components/GameTitleSlide.jsx'
import { DecisionOutcomeSlide } from '../features/finale/components/DecisionOutcomeSlide.jsx'
import { TakeItOutcomeSlide } from '../features/finale/components/TakeItOutcomeSlide.jsx'
import { EligibilityRulesSlide } from '../features/finale/components/EligibilityRulesSlide.jsx'
import { PrizeGallerySlide } from '../features/finale/components/PrizeGallerySlide.jsx'
import { JohnPrizesIntroSlide } from '../features/finale/components/JohnPrizesIntroSlide.jsx'
import { JohnGiveawaySlide } from '../features/finale/components/JohnGiveawaySlide.jsx'
import { AiCompetitionWinnerSlide } from '../features/finale/components/AiCompetitionWinnerSlide.jsx'
import { WinnerDecisionSlide } from '../features/finale/components/WinnerDecisionSlide.jsx'
import { summerDrawArtwork } from '../data/summerDrawArtwork.js'
import { openingRulesArtwork } from '../data/openingRulesArtwork.js'
import { PrizeLayoutReference } from '../features/finale/components/PrizeLayoutReference.jsx'
import { GrandFinaleShortlist } from '../features/finale/components/GrandFinaleShortlist.jsx'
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

const grandPrizeBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/grand-prize-theatre-4k.webp`
const fastSevenBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/fast-seven-curtains.png`
const decisionVaultBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/decision-christmas-vault.png`
const takeItBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/take-it-christmas-lounge.png`
const riskItBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/risk-it-christmas-vault.png`
const letsBeginBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/lets-begin-av-stage.png`
const aiAwardBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/ai-competition-av-stage.png`
const aiAwardForegroundUrl = `${import.meta.env.BASE_URL}illustrations/ai-competition/ai-av-award-mascot.png`
const resultsCelebrationBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/finale-winners-celebration.png`
const resultsTitleUrl = `${import.meta.env.BASE_URL}illustrations/finale/thats-a-wrap.png`
const contendersBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/grand-prize-contenders/01-finalists-stage.png`
const intermissionBackgroundUrl = `${import.meta.env.BASE_URL}illustrations/intermission/break-party-background-management.png`
const johnChristmasBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/under-the-christmas-tree-fireplace.png`
const johnChristmasPortraitBackgroundUrl = `${import.meta.env.BASE_URL}backgrounds/under-the-christmas-tree-fireplace-portrait.png`
const grandPrizeTitleUrl = `${import.meta.env.BASE_URL}illustrations/grand-prize/grand-prize-title.png`

export default function App() {
  const draw = useDraw()
  const testMode = useTestMode()
  const { state, dispatch, slide, winner, winnerStatus, winnerSpotlight, winnerCelebration, entries, returnedPrizes, isComplete, dialogSlide, validation, decision } = draw
  const breakRemainingMs = useIntermissionCountdown({ state, slide, dispatch })
  const presentationKey = `${slide.id}:${winnerCelebration ? 'celebration' : 'draw'}`
  const stageRef = useRef(null)
  const preloadedArtworkRef = useRef(null)
  useEffect(() => {
    // Retain decoded artwork so reel symbols, decorations and finale cards are ready to show.
    const images = [winnerSlotArtworkUrl, grandPrizeBackgroundUrl, fastSevenBackgroundUrl, decisionVaultBackgroundUrl, takeItBackgroundUrl, riskItBackgroundUrl, letsBeginBackgroundUrl, contendersBackgroundUrl,
      johnChristmasBackgroundUrl, johnChristmasPortraitBackgroundUrl, intermissionBackgroundUrl, thankYouArtworkUrl, aiAwardBackgroundUrl, aiAwardForegroundUrl,
      resultsCelebrationBackgroundUrl, resultsTitleUrl,
      `${import.meta.env.BASE_URL}illustrations/intermission/break-food-platter.png`,
      `${import.meta.env.BASE_URL}illustrations/intermission/break-drinks.png`,
      grandPrizeTitleUrl, `${import.meta.env.BASE_URL}${grandPrize.image}`, ...grandWinnerAssetUrls,
      ...[...winnerSuccessArtworks, grandWinnerSuccessArtwork].map(({ src }) => `${import.meta.env.BASE_URL}${src}`),
      `${import.meta.env.BASE_URL}illustrations/opening-rules/festive-christmas-card.png`,
      ...Object.values(winnerSlotDecorations).map(({ src }) => src),
      ...optInDecorations.map(({ src }) => src),
      ...Object.values(summerDrawArtwork).map(({ file }) => `${import.meta.env.BASE_URL}illustrations/summer-draw/${file}`),
      ...Object.values(openingRulesArtwork).map(({ file }) => `${import.meta.env.BASE_URL}illustrations/opening-rules/${file}`)].map((source) => {
      const image = new Image()
      image.decoding = 'async'
      image.fetchPriority = 'low'
      image.src = source
      return image
    })
    preloadedArtworkRef.current = images
    void Promise.allSettled(images.map((image) => image.decode()))
    return () => { preloadedArtworkRef.current = null }
  }, [])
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
  useFinaleOfferMotion(stageRef, { slide, state, dispatch })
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
  const summerSlide = winnerCelebration || ['game-title', 'mystery', 'lets-begin', 'finale-anticipation', 'rules', 'gallery', 'john-intro', 'john-giveaway', 'ai-award', 'decision', 'outcome'].includes(slide.type)
  const theatreBackground = ['offer', 'mystery'].includes(slide.type) && !state.holdingMode
  const johnChristmasBackground = ['john-intro', 'john-giveaway'].includes(slide.type) && !state.holdingMode
  const fastSevenPrizeBackground = slide.type === 'prize' && !slide.isGrand && !winnerCelebration && !state.holdingMode
  const fastSevenBackground = (['game-title', 'gallery'].includes(slide.type) || fastSevenPrizeBackground) && !state.holdingMode
  const vaultDecisionBackground = slide.type === 'decision' && !decision?.confirmed && !state.holdingMode
  const grandWinnerBackground = winnerCelebration && slide.isGrand && !state.holdingMode
  const takeItBackground = ((winnerCelebration && !slide.isGrand) || (slide.type === 'outcome' && decision?.choice === 'keep')) && !state.holdingMode
  const riskItBackground = slide.type === 'outcome' && decision?.choice === 'enter' && !state.holdingMode
  const letsBeginBackground = ['lets-begin', 'finale-anticipation'].includes(slide.type) && !state.holdingMode
  const contendersStageBackground = slide.type === 'choices' && !state.holdingMode
  const intermissionBackground = slide.id === 'intermission' && !state.holdingMode
  const thankYouBackground = slide.type === 'thank-you' && !state.holdingMode
  const aiAwardBackground = slide.type === 'ai-award' && !state.holdingMode
  const resultsCelebrationBackground = slide.type === 'results' && !state.holdingMode
  let slideBackgroundUrl
  if (theatreBackground) slideBackgroundUrl = grandPrizeBackgroundUrl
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
    case 'thank-you': content = <ThankYouSlide slide={slide} />; break
    case 'game-title': content = <GameTitleSlide slide={slide} beat={state.beat} />; break
    case 'lets-begin': content = <LetsBeginSlide slide={slide} beat={state.beat} />; break
    case 'finale-anticipation': content = <FinaleAnticipationSlide slide={slide} holding={Boolean(state.holdingMode)} />; break
    case 'rules': content = <EligibilityRulesSlide slide={slide} beat={state.beat} />; break
    case 'gallery': content = <PrizeGallerySlide slide={slide} beat={state.beat} prizes={prizes} />; break
    case 'john-intro': content = <JohnGiveawaySlide slide={slide} beat={state.beat}
      title="UNDER THE CHRISTMAS TREE" caption="" />; break
    case 'john-giveaway': content = <JohnPrizesIntroSlide slide={slide} beat={state.beat}
      title={slide.heading.join(' ')} caption={slide.caption.join(' ')} />; break
    case 'ai-award': content = <AiCompetitionWinnerSlide slide={slide} holding={Boolean(state.holdingMode)} />; break
    case 'decision':
      content = decision && <WinnerDecisionSlide slide={slide} prize={decision.prize} number={decision.number}
        decision={decision} holding={Boolean(state.holdingMode)}
        onCommit={(choice) => dispatch({ type: 'COMMIT_DECISION', choice })} onContinue={next} />
      break
    case 'outcome':
      content = decision && <DecisionOutcomeSlide slide={slide} decision={decision}
        holding={Boolean(state.holdingMode)} onContinue={next} />
      break
    case 'prize':
      content = winnerCelebration ? <TakeItOutcomeSlide slide={slide} prize={slide} number={winner} holding={Boolean(state.holdingMode)} />
        : <PrizeSlide slide={slide} beat={state.beat} winner={winner} winnerStatus={winnerStatus}
        entry={winnerEntry}
        onExpandPrize={expandPrize} onExpandWinner={expandWinner}
        prizeTextDelay={prizeSpotlight ? PRIZE_TEXT_DELAY_SECONDS : 0}
        prizePhotoDelay={prizeSpotlight ? PRIZE_IMAGE_DELAY_SECONDS : 0}
        winnerPhotoDelay={freshWinner ? 2 : 0}
        redrawPosition={returnedPrizes.findIndex((prize) => prize.id === slide.redrawOf) + 1}
        redrawCount={returnedPrizes.length}>
        {slide.isGrand && <GrandFinaleShortlist entries={entries} beat={state.beat} />}
      </PrizeSlide>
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

  return <div className={`presentation-app${testMode ? ' test-mode' : ''}${winnerRevealed ? ' winner-revealed' : ''}${prizeHighlighted ? ' prize-highlighted' : ''}${theatreBackground ? ' grand-prize-background' : ''}${johnChristmasBackground ? ' john-christmas-background' : ''}${fastSevenBackground ? ' fast-seven-background' : ''}${fastSevenPrizeBackground ? ' fast-seven-prize-background' : ''}${vaultDecisionBackground ? ' vault-decision-background' : ''}${grandWinnerBackground ? ' grand-winner-background' : ''}${takeItBackground ? ' take-it-background' : ''}${riskItBackground ? ' risk-it-background' : ''}${letsBeginBackground ? ' lets-begin-background' : ''}${contendersStageBackground ? ' contenders-stage-background' : ''}${thankYouBackground ? ' thank-you-background' : ''}${aiAwardBackground ? ' ai-award-background' : ''}${resultsCelebrationBackground ? ' finale-results-background' : ''}${summerSlide ? ' summer-presentation' : ''}`}>
    <PrizeBackdrop visible={prizeHighlighted} image={slideBackgroundUrl}
      mobileImage={johnChristmasBackground ? johnChristmasPortraitBackgroundUrl : undefined} />
    {slide.type === 'prize' && !winnerCelebration && <WinnerBackdrop key={slide.id} number={winner} visible={winnerRevealed}
      celebrate={winnerStatus === 'keep'} />}
    <ChristmasCorners hidden={Boolean(state.holdingMode) || winnerRevealed || theatreBackground || summerSlide || fastSevenPrizeBackground || contendersStageBackground || intermissionBackground || thankYouBackground || resultsCelebrationBackground} />
    <ChristmasLights hidden={Boolean(state.holdingMode) || theatreBackground || summerSlide || fastSevenPrizeBackground || contendersStageBackground || intermissionBackground || thankYouBackground || resultsCelebrationBackground} />
    <main ref={stageRef} className="stage" aria-label="Vizcom Christmas - The Fast 7: Risk It or Take It"
      tabIndex={-1} hidden={Boolean(state.holdingMode)} aria-hidden={Boolean(state.holdingMode)}>
      <section key={presentationKey} id={slide.id}
        className={`view active${slide.intro && state.beat === 0 && !winnerEntry ? ' intro-only' : ''}${slide.type === 'prize' && !winnerCelebration ? ` prize-round ${slide.theme}` : ''}${winnerSpotlight && !winnerCelebration ? ' winner-spotlight' : ''}${state.winnerDockPending ? ' winner-docking' : ''}${slide.type === 'offer' ? ' finale-offer' : ''}${summerSlide ? ` summer-view summer-${winnerCelebration ? 'outcome' : slide.type}` : ''}${['choices', 'results'].includes(slide.type) ? ' finale-view' : ''}`}
        data-redraw-of={slide.redrawOf} aria-labelledby={`${slide.id}-${slide.intro && !winnerCelebration ? 'intro' : 'heading'}`}>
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
