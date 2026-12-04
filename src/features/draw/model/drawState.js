import { contestants } from '../../../data/contestants.js'
import { prizes, legacyJohnPrizeIds } from '../../../data/prizes.js'
import { slides } from '../../../data/slides.js'
import { createFinaleState } from '../../finale/model/finaleState.js'
import { nextAutoRevealBeat } from './autoReveal.js'
import { canStartIntermissionHolding } from './intermissionHolding.js'
import { INTERMISSION_DURATION_MS } from './intermissionCountdown.js'
import { prizePresentationFor } from './prizePresentation.js'
import { confirmedDecisionFor, decisionRoundFor, decisionViewFor, pauseDecisionRounds, reconcileDecisionRounds, WINNER_SLIDE_DURATION_MS } from '../../finale/model/winnerDecision.js'

export const storageKeys = {
  winners: 'vizcom-lucky-draw-winners-2026',
  finale: 'vizcom-lucky-draw-finale-2026',
}

export function contestantNumber(value) {
  const input = String(value ?? '').trim()
  if (!/^\d{1,2}$/.test(input)) return null
  const number = input.padStart(2, '0')
  return Object.hasOwn(contestants, number) ? number : null
}

function finaleFor(state) {
  return createFinaleState({
    prizes,
    contestantNumbers: Object.keys(contestants),
    saved: state.finale,
  })
}

function lockFinaleChoices(state) {
  if (!state.finale.locked && prizes.some(({ id }) => !confirmedDecisionFor(state, id))) {
    return { ok: false, state: { ...state,
      choiceMessage: 'Confirm each original winner’s decision before continuing.', message: '' } }
  }
  const finale = finaleFor(state)
  const result = finale.lock(state.winners)
  const snapshot = state.finale.locked && result.ok ? state.finale : finale.getSnapshot()
  return { ok: result.ok, state: { ...state, finale: snapshot, choiceMessage: result.message, message: '' } }
}

export function createDrawState(saved = {}) {
  const winners = {}
  for (const id of [...prizes.map((prize) => prize.id), ...legacyJohnPrizeIds]) {
    const number = contestantNumber(saved.winners?.[id])
    if (number) winners[id] = number
  }
  const finale = finaleFor({ finale: saved.finale })
  const authoritativeWinners = finale.isLocked() ? finale.getSnapshot().originalWinners : winners
  finale.reconcile(authoritativeWinners)
  return {
    winners: { ...authoritativeWinners },
    finale: finale.getSnapshot(),
    slideIndex: 0,
    beat: 0,
    holdingMode: null,
    intermissionHoldingStarted: false,
    intermissionEndsAt: null,
    textHidden: false,
    dialog: null,
    input: '',
    winnerEntryPending: null,
    winnerDockPending: null,
    winnerReveal: null,
    freshWinnerReveal: null,
    decisionRounds: {},
    message: '',
    choiceMessage: '',
  }
}

export function winnerFor(slide, state) {
  if (!slide) return null
  if (slide.isGrand) return state.finale.grandWinner
  if (slide.redrawOf) return state.finale.replacements[slide.redrawOf]
  const decision = confirmedDecisionFor(state, slide.id)
  const replacement = ['enter', 'forfeit'].includes(decision?.choice)
    ? contestantNumber(state.finale.replacements[slide.id]) : null
  if (replacement && finaleFor(state).validateReplacement(slide.id, replacement, state.winners).ok) return replacement
  return state.winners[slide.id]
}

export function slideEnabled(slide, state) {
  if (slide.type === 'decision') return !state.finale.locked && Boolean(state.winners[slide.prizeId]) &&
    !confirmedDecisionFor(state, slide.prizeId)
  if (slide.type === 'outcome') return ['keep', 'enter'].includes(confirmedDecisionFor(state, slide.prizeId)?.choice)
  if (slide.redrawOf) return ['enter', 'forfeit'].includes(confirmedDecisionFor(state, slide.redrawOf)?.choice)
  if (slide.isGrand) return state.finale.locked && Object.keys(state.finale.selections).length > 0
  // Once decided, the outcome and any redraw replace this original candidate page.
  if (slide.type === 'prize') return !confirmedDecisionFor(state, slide.id)
  return true
}

function canOpenPrizeEntry(state) {
  const slide = slides[state.slideIndex]
  return Boolean(slide?.type === 'prize' && state.beat === 2 && !state.dialog && !state.holdingMode &&
    !state.winnerReveal && !state.winnerDockPending && slideEnabled(slide, state) && !winnerFor(slide, state) &&
    (!state.finale.locked || slide.redrawOf || slide.isGrand))
}

export function canBeginWinnerEntry(state) {
  return !state.winnerEntryPending && canOpenPrizeEntry(state)
}

function availableBeat(slide, state) {
  if (slide.type !== 'prize') return slide.lastBeat
  if (!winnerFor(slide, state)) return 2
  return 3
}

export function validateWinner(slide, value, state) {
  const number = contestantNumber(value)
  if (!number) return { ok: false, number: null, message: 'Enter a number from 01 to 65.' }
  const finale = finaleFor(state)
  let result
  if (slide.isGrand) result = finale.validateGrand(number, state.winners)
  else if (slide.redrawOf) result = finale.validateReplacement(slide.redrawOf, number, state.winners)
  else if (state.finale.locked || confirmedDecisionFor(state, slide.id)) result = { ok: false, message: 'This decision is final. The original selection cannot be changed.' }
  else {
    const previous = prizes.find((prize) => prize.id !== slide.id && state.winners[prize.id] === number)
    const replacement = Object.entries(state.finale.replacements).find(([, assigned]) => assigned === number)
    result = previous
      ? { ok: false, message: `${contestants[number]} has already won ${previous.name}. Draw another number.` }
      : replacement ? { ok: false, message: `${contestants[number]} has already won a redrawn prize. Draw another number.` }
      : { ok: true, message: '' }
  }
  return { ...result, number }
}

export function getDrawView(state) {
  const finale = finaleFor(state)
  const entries = finale.getEntries(state.winners)
  const returnedPrizes = finale.returnedPrizes(state.winners)
  const isComplete = state.finale.locked && prizes.every((prize) => state.winners[prize.id]) &&
    prizes.every((prize) => confirmedDecisionFor(state, prize.id)) &&
    returnedPrizes.every((prize) => state.finale.replacements[prize.id]) &&
    (!entries.length || Boolean(state.finale.grandWinner))
  const slide = prizePresentationFor(slides[state.slideIndex], state)
  const dialogSlide = state.dialog ? slides.find((item) => item.id === state.dialog) : null
  const winner = winnerFor(slide, state)
  const originalDecision = !slide.redrawOf && !slide.isGrand ? confirmedDecisionFor(state, slide.id) : null
  const winnerStatus = !winner ? null : slide.redrawOf || slide.isGrand ||
    (['enter', 'forfeit'].includes(originalDecision?.choice) && winner !== state.winners[slide.id])
    ? 'keep' : originalDecision?.choice ?? 'pending'
  const winnerCelebration = Boolean(slide.type === 'prize' && winner && winnerStatus === 'keep' && state.beat >= 3 && !state.dialog)
  return {
    slide,
    winner,
    winnerStatus,
    winnerCelebration,
    winnerSpotlight: Boolean(slide.type === 'prize' && !slide.redrawOf && !slide.isGrand &&
      !originalDecision && winner && state.beat === 3 && !state.dialog),
    entries,
    returnedPrizes,
    isComplete: Boolean(isComplete),
    decision: decisionViewFor(state, slide),
    dialogSlide,
    validation: dialogSlide ? {
      ...validateWinner(dialogSlide, state.input, state),
      ...(state.message ? { ok: false, message: state.message } : {}),
    } : null,
  }
}

function openWinner(state, slide) {
  if (state.holdingMode || slide.type !== 'prize') return state
  if (slide.redrawOf && winnerFor(slide, state)) {
    return { ...state, winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null,
      message: 'The replacement winner keeps this prize. The award is final.' }
  }
  if ((state.finale.locked || confirmedDecisionFor(state, slide.id)) && !slide.redrawOf && !slide.isGrand) {
    return { ...state, winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null, message: 'This decision is final. The original selection cannot be changed.' }
  }
  return { ...state, dialog: slide.id, input: winnerFor(slide, state) || '', winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null, message: '' }
}

function beginWinnerEntry(state, slide) {
  return canBeginWinnerEntry(state)
    ? { ...state, winnerEntryPending: { slideId: slide.id, beat: state.beat }, winnerDockPending: null, freshWinnerReveal: null, message: '' }
    : state
}

function navigate(state, slideIndex, beat) {
  const slide = slides[slideIndex]
  const destinationBeat = slide.type === 'prize'
    ? availableBeat(slide, state)
    : Math.min(beat, availableBeat(slide, state))
  const decisionRounds = pauseDecisionRounds(state)
  const decision = decisionViewFor({ ...state, beat: destinationBeat }, slide)
  if (decision && !decision.confirmed && !state.finale.locked && ['prize', 'decision'].includes(slide.type)) {
    const round = decisionRoundFor(state, decision.prizeId)
    // The winner portrait and choice screen are one continuous decision round.
    decisionRounds[decision.prizeId] = { ...round, optionsVisible: true, running: round.remainingMs > 0,
      ...(slide.type === 'prize' ? { winnerSlideRemainingMs: WINNER_SLIDE_DURATION_MS } : {}),
      token: round.remainingMs > 0 ? round.token || { prizeId: decision.prizeId, number: round.number } : null }
  }
  return { ...state, slideIndex, beat: destinationBeat,
    decisionRounds,
    intermissionHoldingStarted: slideIndex === state.slideIndex ? state.intermissionHoldingStarted : false,
    winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null, message: '' }
}

function advanceToNextSlide(state) {
  let index = state.slideIndex + 1
  while (index < slides.length && !slideEnabled(slides[index], state)) index += 1
  if (index >= slides.length) return state
  const next = navigate(state, index, 0)
  return slides[index].holdingBefore ? { ...next, holdingMode: slides[index].holdingBefore } : next
}

export function drawReducer(state, action) {
  const slide = slides[state.slideIndex]
  const decision = decisionViewFor(state, slide)
  const decisionReady = decision && !state.holdingMode && !state.dialog && !state.finale.locked &&
    !state.winnerEntryPending && !state.winnerDockPending && !state.winnerReveal
  const updateDecisionRound = (patch) => ({ ...state,
    decisionRounds: { ...state.decisionRounds, [decision.prizeId]: { ...decisionRoundFor(state, decision.prizeId), ...patch } },
    message: '',
  })
  const commitDecision = (choice) => {
    if (!decisionReady || (slide.type !== 'decision' && choice !== 'forfeit') || decision.confirmed || !decision.optionsVisible ||
      (choice !== 'forfeit' && (decision.expired || !['keep', 'enter'].includes(choice)))) return state
    const finale = finaleFor(state)
    const result = finale.confirmDecision(decision.prizeId, choice, state.winners)
    if (!result.ok) return { ...state, message: result.message }
    const committed = { ...updateDecisionRound({ choice, running: false, token: null,
      ...(choice === 'forfeit' ? { remainingMs: 0 } : {}) }),
    finale: finale.getSnapshot(), choiceMessage: result.message }
    const target = choice === 'forfeit' ? `redraw-${decision.prizeId}` : `outcome-${decision.prizeId}`
    const index = slides.findIndex(({ id }) => id === target)
    return index >= 0 ? navigate(committed, index, 0) : committed
  }
  switch (action.type) {
    case 'START_INTERMISSION_COUNTDOWN': {
      if (slide.id !== 'intermission' || state.intermissionEndsAt != null ||
        !Number.isFinite(action.nowMs) || action.nowMs < 0 ||
        !Number.isFinite(action.nowMs + INTERMISSION_DURATION_MS)) return state
      return { ...state, intermissionEndsAt: action.nowMs + INTERMISSION_DURATION_MS }
    }
    case 'REVEAL_DECISION_OPTIONS':
      return decisionReady && !decision.confirmed ? updateDecisionRound({ optionsVisible: true }) : state
    case 'SELECT_DECISION':
      return decisionReady && !decision.confirmed && !decision.expired && decision.optionsVisible && ['keep', 'enter'].includes(action.choice)
        ? updateDecisionRound({ choice: action.choice }) : state
    case 'START_DECISION_TIMER': {
      if (!decisionReady || decision.confirmed || !decision.optionsVisible || decision.running || decision.expired) return state
      return updateDecisionRound({ running: true, token: { prizeId: decision.prizeId, number: decision.number } })
    }
    case 'PAUSE_DECISION_TIMER':
      return decisionReady && decision.running ? updateDecisionRound({ running: false, token: null }) : state
    case 'TICK_DECISION_TIMER': {
      const round = decision && decisionRoundFor(state, decision.prizeId)
      if (!decisionReady || decision.confirmed || !round.running || !round.token ||
        action.expectedTimer !== round.token || round.token.prizeId !== decision.prizeId ||
        round.token.number !== decision.number || !Number.isFinite(action.elapsedMs) || action.elapsedMs <= 0) return state
      const remainingMs = Math.max(0, round.remainingMs - action.elapsedMs)
      if (remainingMs <= 0) return commitDecision('forfeit')
      const winnerSlideRemainingMs = slide.type === 'prize'
        ? Math.max(0, (round.winnerSlideRemainingMs ?? WINNER_SLIDE_DURATION_MS) - action.elapsedMs)
        : round.winnerSlideRemainingMs
      const ticked = updateDecisionRound({ remainingMs, winnerSlideRemainingMs, running: true, token: round.token })
      if (slide.type === 'prize' && winnerSlideRemainingMs === 0) {
        const index = slides.findIndex(({ id }) => id === `decision-${decision.prizeId}`)
        return index >= 0 ? navigate(ticked, index, 0) : ticked
      }
      return ticked
    }
    case 'COMMIT_DECISION': return ['keep', 'enter'].includes(action.choice) ? commitDecision(action.choice) : state
    case 'CONFIRM_DECISION': return commitDecision(decision?.choice)
    case 'EDIT_DECISION': return state
    case 'AUTO_INTERMISSION_HOLDING': {
      if (action.expectedState !== state || action.slideId !== slide.id || action.beat !== state.beat ||
        !canStartIntermissionHolding(slide, state)) return state
      return { ...state, holdingMode: 'placeholders', intermissionHoldingStarted: true, message: '' }
    }
    case 'AUTO_REVEAL': {
      if (state.dialog || state.winnerEntryPending || state.winnerDockPending || state.holdingMode || action.slideId !== slide.id || action.beat !== state.beat) return state
      if (action.expectedState && action.expectedState !== state) return state
      const beat = nextAutoRevealBeat(slide, state.beat)
      // Never route a timer through NEXT: it can leave this slide or open entry.
      return beat === null ? state : { ...state, beat }
    }
    case 'COMPLETE_WINNER_ENTRY': {
      const transition = state.winnerEntryPending
      if (!transition || action.expectedTransition !== transition || transition.slideId !== slide.id ||
        transition.beat !== state.beat || !canOpenPrizeEntry(state)) return state
      return openWinner(state, slide)
    }
    case 'COMPLETE_WINNER_DOCK': return state
    case 'NEXT': {
      if (state.dialog || state.winnerEntryPending || state.winnerDockPending) return state
      if (state.holdingMode) {
        if (slide.id !== 'intermission' || state.holdingMode !== 'placeholders' || state.winnerReveal) return state
        return advanceToNextSlide({ ...state, holdingMode: null })
      }
      const view = getDrawView(state)
      if (slide.type === 'results') {
        if (!view.isComplete) return { ...state, message: 'Complete the remaining awards before starting the photo slideshow.' }
        if (action.hasPhotos === false) return { ...state, message: 'No photos added yet.' }
        return { ...state, holdingMode: 'photos', message: '' }
      }
      if (slide.type === 'choices') {
        const result = lockFinaleChoices(state)
        return result.ok ? advanceToNextSlide(result.state) : result.state
      }
      if (slide.type === 'decision' && !decision?.confirmed) {
        return { ...state, message: 'Confirm this winner’s choice before continuing.' }
      }
      if (slide.type === 'prize' && state.beat >= 2 && !view.winner) return beginWinnerEntry(state, slide)
      if (view.winnerSpotlight && !slide.redrawOf && !slide.isGrand && !confirmedDecisionFor(state, slide.id)) {
        const index = slides.findIndex(({ id }) => id === `decision-${slide.id}`)
        return index >= 0 ? navigate(state, index, 0) : state
      }
      if (state.beat < slide.lastBeat && slideEnabled(slide, state) && !view.winnerCelebration) return navigate(state, state.slideIndex, state.beat + 1)
      return advanceToNextSlide(state)
    }
    case 'BACK': {
      if (state.holdingMode) return state
      const cancellingEntry = Boolean(state.dialog || state.winnerReveal || state.winnerEntryPending)
      const cancelled = state.dialog || state.input || state.winnerReveal || state.winnerEntryPending || state.winnerDockPending || state.freshWinnerReveal
        ? { ...state, dialog: null, input: '', winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null }
        : state
      if (slide.type === 'prize' && !winnerFor(slide, cancelled) && cancellingEntry) {
        return navigate(cancelled, state.slideIndex, 2)
      }
      if (slide.type !== 'prize' && state.beat > 0) {
        return navigate(cancelled, state.slideIndex, state.beat - 1)
      }
      let index = state.slideIndex - 1
      while (index >= 0 && !slideEnabled(slides[index], cancelled)) index -= 1
      return index >= 0 ? navigate(cancelled, index, availableBeat(slides[index], cancelled)) : cancelled
    }
    case 'HOME': return navigate(state, 0, 0)
    case 'END': {
      let index = slides.findIndex((item) => item.type === 'choices')
      if (state.finale.locked) {
        const pending = slides.findIndex((item) => (item.redrawOf || item.isGrand) && slideEnabled(item, state) && !winnerFor(item, state))
        index = pending >= 0 ? pending : slides.length - 1
      }
      return navigate(state, index, availableBeat(slides[index], state))
    }
    case 'OPEN_WINNER': return slide.type === 'prize' && state.beat === 2 && !state.dialog && !winnerFor(slide, state)
      ? beginWinnerEntry(state, slide) : openWinner(state, slide)
    case 'CHANGE_INPUT': return { ...state, input: String(action.value).replace(/\D/g, '').slice(0, 2), winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null, message: '' }
    case 'CLOSE_WINNER': return { ...state, dialog: null, input: '', winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null }
    case 'START_WINNER_REVEAL': {
      if (state.winnerReveal || state.holdingMode || state.dialog !== slide.id || slide.type !== 'prize') return state
      const validation = validateWinner(slide, state.input, state)
      if (!validation.ok) return state
      // The number settles before an award is committed or the entry frame closes.
      return { ...state, winnerReveal: { slideId: slide.id, number: validation.number, input: state.input } }
    }
    case 'ANNOUNCE_WINNER': {
      if (action.expectedReveal && (action.expectedReveal !== state.winnerReveal || state.holdingMode ||
        action.expectedReveal.slideId !== state.dialog || action.expectedReveal.slideId !== slide.id ||
        action.expectedReveal.input !== state.input)) return state
      const target = slides.find((item) => item.id === state.dialog)
      if (!target) return state
      const validation = validateWinner(target, state.input, state)
      if (!validation.ok) return state
      const finale = finaleFor(state)
      const winners = { ...state.winners }
      let result = { ok: true }
      if (target.isGrand) result = finale.setGrand(validation.number, winners)
      else if (target.redrawOf) result = finale.setReplacement(target.redrawOf, validation.number, winners)
      else {
        winners[target.id] = validation.number
        finale.reconcile(winners)
      }
      if (!result.ok) return state
      const announced = { ...state, winners, finale: finale.getSnapshot(), decisionRounds: reconcileDecisionRounds(state, winners) }
      return { ...navigate(announced, state.slideIndex, 3),
        dialog: null, input: '', freshWinnerReveal: { slideId: target.id, number: validation.number } }
    }
    case 'CLEAR_WINNER': {
      const cancelledState = state.winnerReveal || state.winnerEntryPending || state.winnerDockPending || state.freshWinnerReveal
        ? { ...state, winnerEntryPending: null, winnerDockPending: null, winnerReveal: null, freshWinnerReveal: null } : state
      const target = slides.find((item) => item.id === state.dialog)
      if (!target) return cancelledState
      const finale = finaleFor(state)
      const winners = { ...state.winners }
      let result = { ok: true }
      if (target.isGrand) result = finale.clearGrand()
      else if (target.redrawOf) result = finale.clearReplacement(target.redrawOf)
      else if (finale.isLocked() || confirmedDecisionFor(state, target.id)) return cancelledState
      else {
        delete winners[target.id]
        finale.reconcile(winners)
      }
      return result.ok
        ? { ...cancelledState, winners, finale: finale.getSnapshot(), decisionRounds: reconcileDecisionRounds(state, winners), beat: Math.min(state.beat, 2), dialog: null, input: '' }
        : { ...cancelledState, message: result.message }
    }
    case 'TOGGLE_CHOICE': {
      return state
    }
    case 'LOCK_CHOICES': return lockFinaleChoices(state).state
    case 'UNLOCK_CHOICES': return state
    case 'TOGGLE_HOLDING': return { ...state, holdingMode: state.holdingMode ? null : 'placeholders',
      intermissionHoldingStarted: state.intermissionHoldingStarted || (!state.holdingMode && slide.id === 'intermission') }
    case 'RESUME': return { ...state, holdingMode: null }
    case 'TOGGLE_TEXT': return { ...state, textHidden: !state.textHidden }
    case 'RESET': return createDrawState()
    default: return state
  }
}
