import { getWord, wordSvg, type Universe } from '@multiverse-ui/react'

const don = { __html: wordSvg(getWord('don'), { id: 'hero-don', color: '#ff3b5c' }) }

const pick = (i: number, seed: number) => {
  const n = Math.sin(i * 91.7 + seed * 47.3) * 9973
  return n - Math.floor(n)
}
/** A row of setback towers. Every few blocks one of them earns a spire. */
function city(seed: number, low: number, tall: number) {
  let x = -10,
    line = `M${x} 240`
  const lights: string[] = []
  for (let i = 0; x < 1260; i++) {
    const w = 34 + Math.round(pick(i, seed) * 46),
      h = low + Math.round(pick(i, seed + 1) ** 2 * tall),
      top = 240 - h
    if (i % 3 === 1) {
      const m = x + w / 2
      line += `V${top + 22}H${x + 7}V${top + 9}H${x + 14}V${top}H${m - 2}V${top - 26}H${m + 2}V${top}H${x + w - 14}V${top + 9}H${x + w - 7}V${top + 22}H${x + w}`
    } else line += `V${top}H${x + w}`
    for (let row = 0; row < h / 13 - 3; row++)
      for (let col = 0; col < w / 9 - 2; col++)
        if (pick(i * 97 + row * 13 + col, seed + 2) > 0.88)
          lights.push(`M${x + 9 + col * 9} ${top + 30 + row * 13}h3v5h-3z`)
    x += w
  }
  return [line + 'V240Z', lights.join('')]
}
const [far] = city(3, 70, 90)
const [near, windows] = city(8, 34, 84)

/** Splash art behind the page title. Marvel uses the printed POW, the others are drawn here. */
export function HeroArt({ universe }: { universe: Universe }) {
  if (universe === 'dc')
    return (
      <svg className="signal" viewBox="0 0 500 200" aria-hidden="true">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ffe46b" stopOpacity=".85" />
            <stop offset="1" stopColor="#ffe46b" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <g className="signal-beam">
          <path d="M392 240 296 78 430 40Z" fill="url(#beam)" />
          <ellipse cx="363" cy="62" rx="82" ry="48" transform="rotate(-15 363 62)" fill="#ffe46b" />
          <ellipse cx="361" cy="60" rx="71" ry="39" transform="rotate(-15 361 60)" fill="#fff8c9" />
          <g transform="translate(313 41) rotate(-15) scale(1.75)" fill="#0a0f1e">
            <path d="M0 34 11 2H22L23 16 34 2H48L37 34H27L33 17 18 35H16L14 16 8 34Z" />
          </g>
        </g>
      </svg>
    )
  if (universe === 'anime') return <span className="don" aria-hidden="true" dangerouslySetInnerHTML={don} />
  return null
}
export function HeroScene({ universe }: { universe: Universe }) {
  if (universe === 'dc')
    return (
      <svg className="skyline" viewBox="0 0 1240 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d={far} fill="#1a2a50" />
        <path d={near} fill="#060a15" />
        <path d={windows} fill="#ffd95a" />
      </svg>
    )
  if (universe === 'anime')
    return (
      <svg className="clouds" viewBox="0 0 1240 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path
          d="M-20 220V170C10 120 70 118 96 146 110 96 190 78 226 122 262 84 330 96 340 142 384 128 424 150 428 184 480 170 520 190 530 220ZM700 220C704 186 748 168 786 184 792 128 868 104 912 138 936 82 1038 70 1066 128 1110 96 1186 112 1192 158 1220 146 1250 156 1262 180V220Z"
          fill="#ffb3cd"
        />
        <path
          d="M-20 220V184C14 138 66 136 98 164 120 116 186 100 222 142 258 106 316 116 330 160 372 148 408 168 414 200 450 190 486 200 496 220ZM736 220C746 196 772 188 802 200 812 148 872 128 914 160 942 106 1028 96 1060 150 1100 122 1168 136 1180 178 1212 166 1244 176 1262 196V220Z"
          fill="#fff"
        />
      </svg>
    )
  return null
}
