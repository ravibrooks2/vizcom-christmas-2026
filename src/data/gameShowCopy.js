export const gameShowCopy = {
  title: 'THE FAST 7 GAME',
  subtitle: 'RISK IT OR TAKE IT',
  tagline: '7 prizes. 1 Grand Prize. 30 seconds to decide.',
  startTime: '7:45 PM',
  grandPrize: '$1,500 Crown Perth Gift Card',
}

// Short audience copy; printed cards retain the full rules below.
export const howToPlayCopy = {
  instruction: ['If your number is drawn, you have ', '30 seconds', ' to choose.'],
  choices: [
    { id: 'keep', title: 'TAKE IT', body: 'Keep your guaranteed prize.' },
    { id: 'enter', title: 'RISK IT', body: 'Give up your prize for a chance to win the Grand Prize.' },
  ],
  timeoutTitle: 'TIME’S UP?',
  timeout: 'You lose your prize and Grand Prize opportunity. The prize is immediately redrawn.',
  johnNote: "John’s prizes are separate. Everyone remains eligible.",
  fullRules: 'Full rules are on your table card.',
}

// Earlier expanded presentation copy, retained as a backup.
export const gameRules = [
  {
    title: 'Your number. Your moment.',
    body: 'Every attendee has a unique number. If yours is drawn, you get a guaranteed Fast 7 prize and 30 seconds to make a big decision.',
    artwork: 'lotteryCage',
  },
  {
    title: 'Take it or risk it.',
    body: 'TAKE IT and keep your guaranteed prize, or RISK IT and give it up for a place in the $1,500 Crown Perth Gift Card draw. You cannot win both a Fast 7 prize and the Grand Prize.',
    artwork: 'mysteryGift',
  },
  {
    title: 'Thirty seconds means thirty.',
    body: 'Choose before the countdown reaches zero. No answer means your prize is forfeited and immediately redrawn, with no Grand Prize entry.',
    artwork: 'brassStopwatch',
  },
  {
    title: 'Final answer. No take-backs.',
    body: 'The moment you choose TAKE IT or RISK IT, your decision is locked in. Dramatic pauses are welcome; negotiations with the clock are not.',
    artwork: 'redrawGift',
  },
  {
    title: 'One Fast 7 moment each.',
    body: 'Each attendee has only one Fast 7 opportunity, including a redraw. Redraw winners must accept their prize and cannot exchange it for Grand Prize entry.',
    artwork: 'johnGifts',
  },
  {
    title: 'Be here for the big finish.',
    body: 'The Grand Prize is drawn at the end of the night from confirmed RISK IT entrants. You must be present to win, so save your disappearing act for later.',
    artwork: 'mysteryGift',
  },
]

export const johnPrizesNote = "John's Under the Christmas Tree prizes are separate, and everyone remains eligible."

// Approved wording supplied for the printed table cards.
export const tableCardCopy = {
  brand: 'VIZCOM CHRISTMAS PARTY 2026',
  title: 'THE FAST 7',
  subtitle: 'RISK IT OR TAKE IT',
  tagline: '7 prizes. 1 Grand Prize. 30 seconds to decide.',
  howToPlayTitle: 'HOW TO PLAY',
  howToPlay: 'Every attendee has been allocated a unique number. If your number is drawn, you have 30 seconds to make your decision.',
  takeItTitle: 'TAKE IT',
  takeIt: 'Keep your guaranteed prize and exit the Fast 7 competition.',
  riskItTitle: 'RISK IT',
  riskIt: 'Give up your prize for a chance to win the Grand Prize.',
  rulesTitle: 'THE RULES',
  rules: [
    'No decision within 30 seconds? You forfeit your prize and Grand Prize opportunity.',
    'Redrawn prizes must be accepted and cannot be exchanged for Grand Prize entry.',
    'Each attendee has only one opportunity in the Fast 7 competition.',
    'You cannot win both a Fast 7 prize and the Grand Prize.',
    "John's Under the Christmas Tree prizes are separate, and everyone remains eligible.",
    'You must be present to win.',
  ],
  finaleTitle: 'THE GRAND PRIZE FINALE',
  finale: 'One draw. One winner. Winner takes all.',
  closing: 'Will you risk it or take it?',
  startTime: '7:45 PM',
}
