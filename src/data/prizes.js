// Prize copy and amounts live here; display components use the same records.
export const prizes = [
  {
    "id": "amazon",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-shopping",
    "intro": "Your wish list called",
    "heading": [
      "Add a little joy",
      "to your cart."
    ],
    "label": "A little cart blanche",
    "name": "Amazon Voucher",
    "value": 250,
    "icon": "parcel",
    "image": "prizes/prize-1.png",
    "caption": "Happy shopping. Try to wait until the applause finishes.",    "number": 1
  },
  {
    "id": "rm-williams",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-leather",
    "intro": "A step above",
    "heading": [
      "Put your best",
      "boot forward."
    ],
    "label": "Good taste. Great stride.",
    "name": "R.M. Williams Voucher",
    "value": 250,
    "icon": "boot",
    "image": "prizes/prize-2.png",
    "caption": "Looking sharp. Your next step is collecting this voucher.",    "number": 2
  },
  {
    "id": "mandoon-estate",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-estate",
    "intro": "Make an occasion of it",
    "heading": [
      "Turn “sometime”",
      "into a plan."
    ],
    "label": "An occasion worth making",
    "name": "Mandoon Estate Voucher",
    "value": 250,
    "icon": "cheers",
    "image": "prizes/prize-3.png",
    "caption": "Cheers to that. Your next outing just got closer.",    "number": 3
  },
  {
    "id": "coles-myer",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-everyday",
    "intro": "A very useful win",
    "heading": [
      "A little more choice.",
      "A lot to smile about."
    ],
    "label": "Spend it your way",
    "name": "Coles / Myer Gift Card",
    "value": 250,
    "icon": "bag",
    "image": "prizes/prize-4.png",
    "caption": "Essentials or treats? You’ve earned the right to decide.",    "number": 4
  },
  {
    "id": "the-iconic",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-style",
    "intro": "Your wardrobe has plans",
    "heading": [
      "Your next great outfit",
      "starts right here."
    ],
    "label": "A very stylish result",
    "name": "The Iconic Gift Card",
    "value": 250,
    "icon": "hanger",
    "image": "prizes/prize-5.png",
    "caption": "Take a bow. You’ve already got the occasion.",    "number": 5
  },
  {
    "id": "barbaro-butchers",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-butcher",
    "intro": "Raise the steaks",
    "heading": [
      "Give Christmas dinner",
      "something to talk about."
    ],
    "label": "A cut above",
    "name": "Barbaro Butchers Voucher",
    "value": 250,
    "icon": "steak",
    "image": "prizes/prize-6.png",
    "caption": "Well done. Collect your voucher before someone volunteers you to cook.",    "number": 6
  },
  {
    "id": "delonghi-coffee",
    "type": "prize",
    "lastBeat": 4,
    "theme": "prize-coffee",
    "intro": "A better coffee break",
    "heading": [
      "Your mornings",
      "just got an upgrade."
    ],
    "label": "A better coffee break",
    "name": "DeLonghi Coffee Machine",
    "value": 450,
    "icon": "coffee",
    "image": "prizes/prize-7.png",
    "caption": "We expect a full report after your first coffee.",    "number": 7,
    "valueNote": "Valued at"
  }
]

export const grandPrize = {
  "id": "finale-grand",
  "type": "prize",
  "lastBeat": 4,
  "theme": "prize-finale",
  "intro": "They went for the big one",
  "heading": [
    "One final draw.",
    "One very lucky winner."
  ],
  "label": "The grand prize",
  "name": "Crown Perth Gift Card",
  "value": 1500,
  "icon": "gift",
  "image": "prizes/grand-prize.png",
  "caption": "What a finish. Your $1,500 Crown Perth gift card awaits.",
  "isGrand": true
}

export const eligiblePrizeIds = prizes.map(({ id }) => id)
export const legacyJohnPrizeIds = ['john-philp-1', 'john-philp-2', 'john-philp-3']
