const stickers = [
  ['rocket', 'finale/rocket-gift', 1024, 1536],
  ['ticket', 'summer-draw/entry-ticket', 1536, 1024],
  ['chip', 'finale/all-in-chip', 1254, 1254],
  ['gift', 'finale/sunglasses-gift', 1254, 1254],
  ['ribbon', 'finale/festive-ribbon', 2172, 724],
]

export const optInDecorations = stickers.map(([placement, file, width, height]) => ({
  placement,
  src: `${import.meta.env.BASE_URL}illustrations/${file}.png`,
  width,
  height,
}))
