export function navigationHint({ state, slide, winner, isComplete }) {
  if (state.dialog) return 'Enter drawn number · Enter Announce · ← Cancel and back · Esc Cancel'
  if (state.winnerEntryPending) return 'Number selector coming up · ← Back · H Hold / resume'
  let hint
  if (slide.type === 'choices') hint = 'Decisions are final · Space / → Continue · ← Back · H Hold / resume'
  else if (slide.type === 'video') hint = 'Space / P Play / pause · → Next · ← Back · H Hold / resume'
  else if (slide.type === 'decision') hint = 'K / 1 TAKE IT · R / 2 RISK IT · 30 seconds to decide · ← Back · H Hold / resume'
  else if (slide.type === 'outcome') hint = 'Decision confirmed · Space / → Continue · ← Back · H Hold / resume'
  else if (slide.type === 'results' && isComplete) hint = 'Space / → Show photo slideshow · ← Back · H Hold / resume'
  else if (slide.redrawOf && winner && state.beat >= 3) hint = 'Redraw winner confirmed · Space / → Continue · Award is final · ← Back · H Hold / resume'
  else if (slide.type === 'prize' && winner && state.beat >= 3 && (slide.isGrand || state.finale.decisions?.[slide.id])) {
    hint = 'Winner confirmed · Space / → Continue · Award is final · ← Back · H Hold / resume'
  }
  else if (slide.type === 'prize') hint = state.beat === 3 && winner
    ? 'Countdown running · Choices open automatically after 7 seconds · Space / → Continue to Take It or Risk It · ← Back · H Hold / resume'
    : state.beat >= 2 && !winner
      ? 'Space / → Show number selector · W Enter drawn number · ← Back · H Hold / resume'
      : !winner || (!slide.redrawOf && !slide.isGrand && !state.finale.decisions?.[slide.id]) || slide.isGrand
        ? '← → Move · Space Advance · W Enter / edit number · H Hold / resume'
        : '← → Move · Space Advance · Award is final · H Hold / resume'
  else hint = '← → Move · Space Advance · Home / End · H Hold / resume'
  return `${state.message ? `${state.message} · ` : ''}${hint} · Ctrl+Alt+R Reset`
}
