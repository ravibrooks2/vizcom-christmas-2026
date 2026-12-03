import test from 'node:test'
import assert from 'node:assert/strict'
import { prizes } from '../src/data/prizes.js'
import { slides } from '../src/data/slides.js'
import { createDrawState, getDrawView, slideEnabled } from '../src/features/draw/model/drawState.js'
import { confirmedSavedDraw } from './helpers/decisionFixtures.js'
import { dispatch, currentSlide, onSlide, openEntry, announceEntry, originals } from './helpers/flowFixtures.js'

const previous = ['lets-begin', 'outcome-amazon', 'outcome-rm-williams', 'outcome-mandoon-estate',
  'outcome-coles-myer', 'outcome-the-iconic', 'outcome-barbaro-butchers']
const following = ['outcome-rm-williams', 'outcome-mandoon-estate', 'outcome-coles-myer',
  'outcome-the-iconic', 'outcome-barbaro-butchers', 'outcome-delonghi-coffee', 'intermission']
const byId = (id) => slides.find((slide) => slide.id === id)

function resolvedOriginal(id, choice) {
  const selections = choice === 'enter' ? { [id]: originals[id] } : {}
  const saved = confirmedSavedDraw(originals, selections)
  saved.finale.decisions[id] = { number: originals[id], choice }
  return createDrawState(saved)
}

test('all seven confirmed choices replace the original candidate page in Back and forward history, including reload', () => {
  prizes.forEach(({ id }, index) => {
    for (const choice of ['keep', 'enter', 'forfeit']) {
      const confirmed = resolvedOriginal(id, choice)
      for (const state of [confirmed, createDrawState(JSON.parse(JSON.stringify(confirmed)))]) {
        assert.equal(slideEnabled(byId(id), state), false, `${id}: no original candidate replay`)
        assert.equal(slideEnabled(byId(`decision-${id}`), state), false)
        assert.equal(slideEnabled(byId(`outcome-${id}`), state), choice !== 'forfeit')
        const historicalId = choice === 'forfeit' ? `redraw-${id}` : `outcome-${id}`
        const historical = onSlide(state, historicalId, choice === 'forfeit' ? 2 : 0)
        const back = dispatch(historical, 'BACK')
        assert.equal(currentSlide(back).id, previous[index], `${id}/${choice}: preceding slide`)
        const returned = dispatch(back, 'NEXT')
        assert.equal(currentSlide(returned).id, historicalId, `${id}/${choice}: same historical outcome`)
        assert.equal(returned.winners, state.winners)
        assert.equal(returned.finale, state.finale)
        assert.equal(returned.winnerDockPending, null)
        assert.equal(returned.dialog, null)
      }
    }
  })
})

test('Back from every completed redraw skips forfeited contestants and keeps only deliberate RISK IT entry outcomes', () => {
  prizes.forEach(({ id }, index) => {
    for (const choice of ['enter', 'forfeit']) {
      const awarded = announceEntry(openEntry(resolvedOriginal(id, choice), `redraw-${id}`, '11'))
      const completed = createDrawState(JSON.parse(JSON.stringify(awarded)))
      const celebration = onSlide(completed, `redraw-${id}`, 3)
      assert.equal(getDrawView(celebration).winnerCelebration, true)
      let back = dispatch(celebration, 'BACK')
      if (choice === 'enter') {
        assert.equal(currentSlide(back).id, `outcome-${id}`)
        assert.equal(getDrawView(back).decision.choice, 'enter')
        back = dispatch(back, 'BACK')
      }
      assert.equal(currentSlide(back).id, previous[index])
      let returned = dispatch(back, 'NEXT')
      if (choice === 'enter') returned = dispatch(returned, 'NEXT')
      assert.equal(currentSlide(returned).id, `redraw-${id}`)
      assert.equal(getDrawView(returned).winner, '11')
      assert.equal(getDrawView(returned).winnerCelebration, true)
      assert.equal(returned.beat, 3)
      const next = dispatch(returned, 'NEXT')
      assert.equal(currentSlide(next).id, following[index])
      const revisited = dispatch(next, 'BACK')
      assert.equal(currentSlide(revisited).id, `redraw-${id}`)
      assert.equal(getDrawView(revisited).winnerCelebration, true)
      assert.equal(revisited.finale, completed.finale)
      assert.equal(revisited.winners, completed.winners)
    }
  })
})

test('legacy original prize positions cannot loop or recreate a paired page after any confirmed choice', () => {
  prizes.forEach(({ id }) => {
    for (const choice of ['keep', 'enter', 'forfeit']) {
      const state = resolvedOriginal(id, choice)
      for (const beat of [0, 1, 2, 3, 4]) {
        const next = dispatch(onSlide(state, id, beat), 'NEXT')
        assert.equal(currentSlide(next).id, choice === 'forfeit' ? `redraw-${id}` : `outcome-${id}`)
        assert.equal(next.winnerDockPending, null)
        assert.equal(next.finale, state.finale)
      }
    }
  })
})
