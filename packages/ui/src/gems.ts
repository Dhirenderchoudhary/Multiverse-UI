type XY = readonly [number, number]

/** Every stone has its own cut. */
const ring = (n: number, rx: number, ry: number, from = 0): XY[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + from) / n) * Math.PI * 2 - Math.PI / 2
    return [Math.cos(a) * rx, Math.sin(a) * ry]
  })
const CUTS: readonly (readonly XY[])[] = [
  ring(8, 13, 13, 0.5),
  ring(6, 12, 14.5),
  [
    [-13, -4],
    [-7, -11],
    [7, -11],
    [13, -4],
    [0, 14],
  ],
  ring(6, 13.5, 12.5, 0.5),
  [
    [-7, -13],
    [7, -13],
    [11.5, -8],
    [11.5, 8],
    [7, 13],
    [-7, 13],
    [-11.5, 8],
    [-11.5, -8],
  ],
  ring(10, 12.5, 14),
]
const line = (points: readonly XY[]) =>
  'M' + points.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L') + 'Z'
/** Facets around a flat top, each as bright as it faces the light above and to the left. */
export const GEMS = CUTS.map((cut) => {
  const top = cut.map(([x, y]): XY => [x * 0.54, y * 0.54 - 0.6])
  return {
    outline: line(cut),
    top: line(top),
    facets: cut.map((a, i) => {
      const j = (i + 1) % cut.length,
        b = cut[j]!,
        mx = a[0] + b[0],
        my = a[1] + b[1]
      return {
        d: line([a, b, top[j]!, top[i]!]),
        // Rounded, because the server and the browser do not agree on the last digits.
        light: Math.round((-(mx * 0.5 + my * 0.86) / (Math.hypot(mx, my) || 1)) * 100) / 100,
      }
    }),
  }
})
