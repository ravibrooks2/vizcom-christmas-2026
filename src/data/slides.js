import { grandPrize, prizes } from './prizes.js'
import { redrawCopy } from './presentationCopy.js'

const title = {
  id: 'title',
  type: 'intro',
  title: true,
  lastBeat: 0,
  heading: ['Welcome to the Vizcom Christmas Lucky Draw'],
  caption: ['All prizes must go'],
}

const intermission = {
  id: 'intermission',
  type: 'intro',
  lastBeat: 2,
  intro: 'Grab some food, enjoy a drink and have a chat.',
  invitation: ['Grab some food, enjoy a drink', 'and have a chat.'],
  heading: ['COME BACK IN 20 MINUTES'],
  caption: ['More prizes still to come'],
}

const specialThanks = {
  id: 'special-thanks',
  type: 'thank-you',
  lastBeat: 0,
  heading: ['A special thank you to…'],
}

const johnGiveaway = {
  id: 'john-prize-winners',
  type: 'john-giveaway',
  lastBeat: 0,
  heading: ['JOHN’S CHRISTMAS GIVEAWAYS'],
  caption: [''],
}

const redraws = prizes.map((prize) => ({
  ...prize,
  id: `redraw-${prize.id}`,
  redrawOf: prize.id,
  ...redrawCopy,
}))

const withDecisions = (prizeList) => prizeList.flatMap((prize) => [
  prize,
  { id: `decision-${prize.id}`, type: 'decision', prizeId: prize.id, lastBeat: 0, theme: 'summer-decision' },
  { id: `outcome-${prize.id}`, type: 'outcome', prizeId: prize.id, lastBeat: 0 },
  redraws.find((redraw) => redraw.redrawOf === prize.id),
])

// This list is the presentation order. The draw model skips unneeded redraws
// and skips the grand-prize round when everyone keeps their original prize.
export const slides = [
  title,
  { id: 'fast-seven-title', type: 'game-title', lastBeat: 0 },
  { id: 'prize-gallery', type: 'gallery', lastBeat: 0, theme: 'summer-gallery' },
  { id: 'john-prizes-intro', type: 'john-intro', lastBeat: 0, theme: 'opening-john-intro' },
  { id: 'mystery-grand-prize', type: 'mystery', lastBeat: 0, theme: 'summer-mystery' },
  { id: 'lets-begin', type: 'lets-begin', lastBeat: 0 },
  ...withDecisions(prizes),
  intermission,
  specialThanks,
  johnGiveaway,
  { id: 'ai-competition-winner', type: 'ai-award', lastBeat: 0, heading: ['AI Competition Winner'] },
  { id: 'finale-choices', type: 'choices', lastBeat: 0, theme: 'finale-view' },
  { id: 'this-is-the-big-one', type: 'finale-anticipation', lastBeat: 0, heading: ['THIS IS THE BIG ONE'] },
  { id: 'finale-offer', type: 'offer', lastBeat: 1, theme: 'finale-offer' },
  grandPrize,
  { id: 'finale-results', type: 'results', lastBeat: 0, theme: 'finale-view' },
]
