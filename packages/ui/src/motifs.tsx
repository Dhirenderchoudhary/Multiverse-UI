import type { Power } from './types'
export function Motif({ power }: { power: Power }) {
  switch (power) {
    case 'arc-reactor':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <circle r="38" strokeDasharray="12 4" strokeWidth="7" />
          <circle r="32" />
          <circle r="45" strokeDasharray="30 41" />
          <path d="M-90 12H-57L-43 26H-32M90-12H57L43-26H32" />
        </g>
      )
    case 'web-slinger':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          {[0, 180].map((i) => (
            <g transform={'rotate(' + i + ')'} key={i}>
              <path d="M28 10 105 45M34 4 106-4M28-7 83-44M30-10 53-52M52 20Q45 5 59 2Q51-12 48-20Q38-20 40-31M78 33Q62 8 86-3Q66-13 67-34Q51-29 48-43" />
            </g>
          ))}
        </g>
      )
    case 'thunder-god':
    case 'speed-force':
    case 'my-hero-academia':
    case 'fullmetal-alchemist':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M-98 18 -79 0 -74 9 -60-18 -63-6 -29-28 -36-11 18-46 12-30 48-37 34-21 70-20 66-5 102-11 80 12 86 10 59 31" />
          <path
            d="M-80-4 -93-18 -74-15 -83-31 -45-19 M-52 13 -69 38 -62 34 -67 46 -39 33 0 24 -8 45 36 21 34 37 64 16"
            strokeWidth="1.5"
          />
        </g>
      )
    case 'gamma-rage':
    case 'attack-on-titan':
    case 'cosmic-tyrant':
    case 'absolute-zero':
    case 'jojo':
      return (
        <g fill="currentColor">
          {[0, 180].map((i) => (
            <path
              key={i}
              transform={'rotate(' + i + ')'}
              d="M24 10 44 34 56 29 78 43 55 24 48 28 35 6ZM53 20 71 15 94 22 70 19 61 26ZM37-28 47-45 59-38 53-24ZM73-15 82-31 96-24 87-11Z"
            />
          ))}
        </g>
      )
    case 'demon-slayer':
    case 'ocean-king':
    case 'one-piece':
      return (
        <g fill="currentColor">
          <path d="M-98 19Q-60-33-39 9T20 14Q70 55 89-15Q88-4 102-8Q79 58 12 34T-98 19M-102 9Q-67-44-12-8T48-37Q31 4-22-21T-102 9" />
          <circle cx="77" cy="27" r="5" />
          <circle cx="90" cy="13" r="3" />
        </g>
      )
    case 'dark-vigilante':
    case 'solo-leveling':
    case 'vibranium':
    case 'emerald-constructs':
      return (
        <g stroke="currentColor" fill="none" strokeWidth="2">
          <path d="M-51-23 -32-37H32L56-19 M51 23 32 37H-32L-56 19 M-64-12H-80V24H-66 M66-24H80V12H64 M-96-4H-74M96 4H74" />
          <path d="M-46 32H47M-47-32H46" strokeDasharray="4 4" />
        </g>
      )
    case 'bleach':
    case 'chainsaw-man':
    case 'amazon-warrior':
    case 'adamantium-claws':
    case 'emerald-archer':
      return (
        <path
          fill="currentColor"
          d="M-90 49 Q20 21 87-51 L-24 43 0 25 -70 51 -42 36 Z M-68 32 -94 38 -20-21 -62 24 -41 9Z"
        />
      )
    case 'dragon-ball':
    case 'solar-strength':
    case 'one-punch-man':
      return (
        <path
          fill="currentColor"
          d="M-70 32 -81-13 -47 6 -58-47 -24-25 -11-55 0-24 31-53 22-8 59-37 57-9 83-27 65 27 0 44Z"
        />
      )
    case 'symbiote':
    case 'chaos-magic':
    case 'chaos-carnival':
    case 'hellfire-rider':
    case 'fear-toxin':
    case 'poison-garden':
      return (
        <path
          fill="currentColor"
          d="M-89-40C-32 6-33-55 0-34Q47-15 91-35Q57-7 94 9T36 34Q14 28 2 47Q-5 28-58 35T-89-40"
        />
      )
    default:
      return (
        <g stroke="currentColor" fill="none" strokeWidth="2">
          <circle r="46" strokeDasharray="12 5" />
          <circle r="41" />
          <ellipse rx="88" ry="25" transform="rotate(-20)" />
          <ellipse rx="65" ry="18" transform="rotate(23)" />
          {power === 'mystic-portal' && <path d="M0-44 39 22H-39ZM0 44 39-22H-39Z" />}
        </g>
      )
  }
}
