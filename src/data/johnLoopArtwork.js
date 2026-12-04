// Native RGBA ImageGen assets; only empty margins are cropped at render time.
export const johnLoopArtwork = {
  poseDurationMs: 6000,
  fadeDurationMs: 700,
  props: { file: 'wrapped-prize-display.png', width: 1670, height: 941, left: 20, bottom: 4, widthPercent: 60, heightPercent: 91 },
  tree: { file: '../opening-rules/john-christmas-tree.png', width: 1024, height: 1536, left: 54, bottom: 3, widthPercent: 25, heightPercent: 97 },
  poses: [
    { id: 'welcome', file: 'john-01-welcome.png', width: 1024, height: 1536, crop: [77, 10, 875, 1502], left: 29, bottom: 0, heightPercent: 103.4 },
    { id: 'present-tv', file: 'john-02-present-tv.png', width: 1024, height: 1536, crop: [162, 10, 800, 1485], left: 33, bottom: 0, heightPercent: 103.4 },
    { id: 'present-speaker', file: 'john-03-present-speaker.png', width: 1024, height: 1536, crop: [140, 7, 779, 1522], left: 36, bottom: 0, heightPercent: 103.4 },
    { id: 'mystery-gifts', file: 'john-04-mystery-gifts.png', width: 1024, height: 1536, crop: [179, 8, 613, 1488], left: 31, bottom: 0, heightPercent: 103.4 },
  ],
}

export const johnLoopImagePaths = [
  johnLoopArtwork.props, ...johnLoopArtwork.poses,
].map(({ file }) => `illustrations/john-loop/${file}`)
