// Keep the original generated alpha pixels; crop surplus margins only in CSS.
const baseUrl = import.meta.env?.BASE_URL ?? '/'

export const selwynTributeArtwork = {
  name: {
    src: `${baseUrl}illustrations/selwyn-tribute/selwyn-scott.png`,
    width: 2172, height: 724, crop: [101, 143, 1975, 436],
  },
  thanks: {
    src: `${baseUrl}illustrations/selwyn-tribute/thank-you.png`,
    width: 2172, height: 724, crop: [56, 78, 2076, 614],
  },
}
