import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { DIGITS, FINAL_SYMBOL, FINAL_SYMBOL_ROW, TARGET_ROW } from '../model/winnerNumberSlots.js'

export const WINNER_NUMBER_ROLL_DURATION_SECONDS = 0.8
export const WINNER_NUMBER_PREVIEW_DURATION_SECONDS = 0.8
export const WINNER_NUMBER_SETTLE_DURATION_SECONDS = 1
export const WINNER_NUMBER_DEBOUNCE_MS = 450
export const WINNER_NUMBER_REEL_DELAY_MS = 160
export const WINNER_NUMBER_HOLD_MS = 350
export const WINNER_NUMBER_CHA_CHING_DELAY_MS = 600

function modulo(value, divisor) {
  return Number.isFinite(value) ? ((value % divisor) + divisor) % divisor : 0
}

function numericPosition(value) {
  return modulo(value, DIGITS.length)
}

// power3.out has a fourth-power position curve. Its remaining-distance
// derivative gives the reel speed without sampling frame timing or wrap jumps.
function selectionMotion(position, start, target, duration) {
  const distance = target - start
  const remaining = Math.max(0, Math.min(1, (target - position) / distance))
  const speed = 4 * distance / duration * remaining ** 0.75
  const rollingSpeed = DIGITS.length / WINNER_NUMBER_ROLL_DURATION_SECONDS
  return Math.min(1, speed / rollingSpeed)
}

/** Preview the entered digits, then celebrate confirmation without choosing a winner. */
export function animateWinnerNumberCounter(display, value, counter, {
  active = true, settling = false, audio, onComplete, onPreviewChange, motionQuery,
} = {}) {
  const raw = String(value ?? '')
  const tracks = Array.from(display.querySelectorAll('[data-winner-slot-track]'))
  const clearMotion = () => tracks.forEach(track => track.style.setProperty('--slot-motion', '0'))
  clearMotion()
  const placeholder = display.querySelector('[data-winner-slot-placeholder]')
  const valid = /^\d{1,2}$/.test(raw)
  const setPlaceholder = (text) => { if (placeholder) placeholder.textContent = text }
  const setStatic = (staticValue) => display.setAttribute('data-slot-static', String(staticValue))
  display.removeAttribute('data-slot-value')

  if ((!active && !settling) || (!raw && settling) || tracks.length !== 2) {
    audio?.stop()
    onPreviewChange?.(null)
    setStatic(true)
    setPlaceholder('')
    return () => {}
  }
  if (raw && !valid) {
    audio?.stop()
    onPreviewChange?.(null)
    setStatic(true)
    setPlaceholder('00')
    return () => {}
  }

  const selected = valid ? String(Number(raw)).padStart(2, '0') : null
  const preference = motionQuery ?? window.matchMedia('(prefers-reduced-motion: reduce)')
  const reels = counter.reels ??= [{ position: 0 }, { position: 2 }]
  let animations = []
  let previewTimers = []
  let debounceTimer
  let completionTimer
  let confirmationAudioTimer
  let confirmationAudioScheduled = false
  let confirmationAudioPlayed = false
  let cancelled = false
  let settled = false
  let completed = false
  let generation = 0
  let mode = settling ? 'settling' : 'rolling'

  const current = (phase) => !cancelled && phase === generation
  const writePosition = (index, phase, motion) => {
    if (!current(phase)) return
    tracks[index].style.setProperty('--slot-position', String(reels[index].position))
    if (motion !== undefined) tracks[index].style.setProperty('--slot-motion', motion.toFixed(3))
  }

  function beginPhase(nextMode) {
    onPreviewChange?.(null)
    mode = nextMode
    generation += 1
    for (const animation of animations) animation.kill()
    animations = []
    clearMotion()
    for (const timer of previewTimers) clearTimeout(timer)
    previewTimers = []
    display.removeAttribute('data-slot-value')
    return generation
  }

  function rollingTween(index, phase) {
    const reel = reels[index]
    reel.position = numericPosition(reel.position)
    const duration = WINNER_NUMBER_ROLL_DURATION_SECONDS + index * 0.12
    writePosition(index, phase, WINNER_NUMBER_ROLL_DURATION_SECONDS / duration)
    return gsap.to(reel, {
      position: reel.position + DIGITS.length,
      duration,
      ease: 'none',
      repeat: -1,
      onUpdate: () => writePosition(index, phase),
    })
  }

  function scheduleCompletion() {
    if (cancelled || completed || completionTimer !== undefined) return
    completionTimer = setTimeout(() => {
      if (cancelled || completed) return
      completed = true
      onComplete?.()
    }, WINNER_NUMBER_HOLD_MS)
  }

  function finishSettling() {
    if (cancelled || settled || !selected) return
    settled = true
    display.setAttribute('data-slot-value', FINAL_SYMBOL.repeat(2))
    // Reduced motion can finish before the delayed sound has started.
    if (!confirmationAudioScheduled || confirmationAudioPlayed) scheduleCompletion()
  }

  function showRolling() {
    const phase = beginPhase('rolling')
    audio?.startRolling()
    setStatic(preference.matches)
    setPlaceholder(preference.matches ? '00' : '')
    if (!preference.matches) animations = tracks.map((_, index) => rollingTween(index, phase))
  }

  function showSelection(finalSelection) {
    const digits = selected
    if (!digits || cancelled || settled) return
    const phase = beginPhase(finalSelection ? 'settling' : 'preview')
    if (finalSelection) {
      if (audio && !confirmationAudioScheduled) {
        confirmationAudioScheduled = true
        audio.finishNumber()
        confirmationAudioTimer = setTimeout(() => {
          if (cancelled) return
          confirmationAudioPlayed = true
          audio.revealLogos()
          if (settled) scheduleCompletion()
        }, WINNER_NUMBER_CHA_CHING_DELAY_MS)
      }
    } else audio?.startRolling()
    const finished = [false, false]
    const finishReel = (index) => {
      if (!current(phase) || finished[index]) return
      finished[index] = true
      if (!finished.every(Boolean)) return
      if (finalSelection) finishSettling()
      else {
        display.setAttribute('data-slot-value', digits)
        audio?.finishNumber()
        onPreviewChange?.(raw)
      }
    }

    setStatic(preference.matches && !finalSelection)
    if (preference.matches) {
      if (finalSelection) {
        // Use the same logo rows as animated mode, without moving the reels.
        setPlaceholder('')
        reels.forEach((reel, index) => {
          reel.position = FINAL_SYMBOL_ROW
          writePosition(index, phase)
        })
        finishSettling()
      } else {
        const visible = ['0', '0']
        setPlaceholder(visible.join(''))
        Array.from(digits).forEach((digit, index) => {
          const revealDigit = () => {
            if (!current(phase)) return
            visible[index] = digit
            setPlaceholder(visible.join(''))
            finishReel(index)
          }
          if (index === 0) revealDigit()
          else previewTimers.push(setTimeout(revealDigit, WINNER_NUMBER_REEL_DELAY_MS))
        })
      }
      return
    }

    setPlaceholder('')
    animations = Array.from(digits, (digit, index) => {
      const reel = reels[index]
      reel.position = numericPosition(reel.position)
      const target = finalSelection ? FINAL_SYMBOL_ROW : TARGET_ROW + Number(digit)
      const start = reel.position
      // Preview reels move together and land apart, without a frozen waiting reel.
      // The logo confirmation keeps its original timing.
      const stagger = index * WINNER_NUMBER_REEL_DELAY_MS / 1000
      const duration = finalSelection
        ? WINNER_NUMBER_SETTLE_DURATION_SECONDS
        : WINNER_NUMBER_PREVIEW_DURATION_SECONDS + stagger
      writePosition(index, phase, finalSelection ? 0 : selectionMotion(start, start, target, duration))
      return gsap.to(reel, {
        position: target,
        duration,
        delay: finalSelection ? stagger : 0,
        ease: 'power3.out',
        onUpdate: () => writePosition(index, phase, selectionMotion(reel.position, start, target, duration)),
        onComplete: () => {
          if (!current(phase) || finished[index]) return
          reel.position = target
          writePosition(index, phase, 0)
          finishReel(index)
        },
      })
    })
  }

  function syncMotionPreference() {
    if (cancelled || settled) return
    if (settling) showSelection(true)
    else if (mode === 'preview') showSelection(false)
    else showRolling()
  }

  if (settling) showSelection(true)
  else if (valid && raw.length === 2) showSelection(false)
  else {
    showRolling()
    if (valid) debounceTimer = setTimeout(() => showSelection(false), WINNER_NUMBER_DEBOUNCE_MS)
  }
  preference.addEventListener('change', syncMotionPreference)
  return () => {
    cancelled = true
    generation += 1
    clearTimeout(debounceTimer)
    clearTimeout(completionTimer)
    clearTimeout(confirmationAudioTimer)
    for (const timer of previewTimers) clearTimeout(timer)
    // Killing retains each current glyph/fraction for the next transition.
    for (const animation of animations) animation.kill()
    clearMotion()
    preference.removeEventListener('change', syncMotionPreference)
  }
}

export function useWinnerNumberCounter(displayRef, value, { active = true, settling = false, audio, onComplete, onPreviewChange } = {}) {
  const counterRef = useRef({ reels: [{ position: 0 }, { position: 2 }] })
  const completionRef = useRef(onComplete)
  const previewRef = useRef(onPreviewChange)
  const enabled = active || settling

  useLayoutEffect(() => {
    completionRef.current = onComplete
    previewRef.current = onPreviewChange
  }, [onComplete, onPreviewChange])

  useLayoutEffect(() => {
    const display = displayRef.current
    if (!display) return
    return animateWinnerNumberCounter(display, value, counterRef.current, {
      active: enabled,
      settling,
      audio,
      onComplete: completionRef.current,
      onPreviewChange: previewRef.current,
    })
  }, [displayRef, value, settling, enabled, audio])
}
