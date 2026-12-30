'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { emit, collections, themes, unleash, type Power } from '@multiverse-ui/react'
import { Volume2, VolumeX } from 'lucide-react'
import { HeroScene } from './Hero'
import { PowerIcon, toneOf } from './Gallery'
import { settings, usePrefs } from './state'

const goods = [
  {
    name: 'Canvas tote',
    price: 38,
    art: <path d="M8 16h24l-3 20H11ZM14 16c0-11 12-11 12 0" />,
  },
  {
    name: 'Enamel mug',
    price: 24,
    art: <path d="M9 12h18v18q0 5-5 5h-8q-5 0-5-5ZM27 17h4q3 0 3 4v3q0 4-4 4h-3" />,
  },
  {
    name: 'Rain jacket',
    price: 96,
    art: <path d="m14 7 6 5 6-5 8 6-3 9-4-2v15H13V20l-4 2-3-9ZM20 12v23" />,
  },
]

const OPENERS = { marvel: 'gamma-rage', dc: 'ocean-king', anime: 'bleach' } as const

/** The front of the gallery: an ordinary checkout, and every power of the universe to hit it with. */
export function Arena() {
  const s = usePrefs()
  const list = collections[s.universe] as readonly Power[]
  const [picked, pick] = useState<Power>(list[0])
  const power = list.includes(picked) ? picked : list[0]
  const order = useRef<HTMLDivElement>(null)
  const pay = useRef<HTMLButtonElement>(null)
  const [gift, wrap] = useState(false)
  // On a phone the powers scroll sideways, so the chosen one is brought into view.
  const arsenal = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = arsenal.current!,
      chosen = row.querySelector<HTMLElement>('[aria-pressed=true]')
    if (chosen && row.scrollWidth > row.clientWidth)
      row.scrollTo({
        left: chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }, [power])
  const options = { ...settings(s), power, universe: s.universe }

  function hit(next: Power, whole = false, at?: { x: number; y: number }) {
    const b = pay.current!.getBoundingClientRect()
    const from = at ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    const root = whole ? order.current!.closest<HTMLElement>('main') : order.current
    if (root)
      void unleash(
        root,
        { ...options, power: next },
        whole ? { x: innerWidth / 2, y: innerHeight / 2 } : from,
      )
  }
  // Each universe introduces itself once, unless the visitor is already busy.
  const introduce = useRef(() => {})
  useEffect(() => {
    introduce.current = () => hit(OPENERS[s.universe])
  })
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (scrollY < 120) {
        pick(OPENERS[s.universe])
        introduce.current()
      }
    }, 1100)
    const busy = () => clearTimeout(timer)
    const events = ['pointerdown', 'keydown', 'wheel'] as const
    events.forEach((name) => addEventListener(name, busy, { passive: true }))
    return () => {
      busy()
      events.forEach((name) => removeEventListener(name, busy))
    }
  }, [s.universe])
  return (
    <div className="intro arena" style={toneOf(power)}>
      <HeroScene universe={s.universe} />
      <div className="pitch">
        <h1 data-mv-piece>
          Powers that hit <em>your whole page</em>
        </h1>
        <p data-mv-piece>
          This checkout is plain HTML. Pick a power, then click anywhere on it. It survives.
        </p>
        <div className="flex flex-wrap gap-2" data-mv-piece>
          <button className="action solid" onClick={() => hit(power, true)}>
            Hit the whole page
          </button>
          <button
            className="action"
            aria-pressed={s.sound}
            onClick={(e) => {
              s.set({ sound: !s.sound })
              if (!s.sound)
                emit({ x: e.clientX, y: e.clientY, phase: 'release' }, { ...options, sound: true })
            }}
          >
            {s.sound ? <Volume2 /> : <VolumeX />}
            {s.sound ? 'Sound is on' : 'Play with sound'}
          </button>
        </div>
      </div>
      <div
        className="order"
        ref={order}
        onClick={(e) => {
          // Any spot takes a hit. The fields still work as fields, and Pay does the same from the keyboard.
          if (!(e.target as Element).closest('input,label,button'))
            hit(power, false, { x: e.clientX, y: e.clientY })
        }}
      >
        <div className="order-head" data-mv-piece>
          <strong>Your order</strong>
          <span>3 items</span>
        </div>
        {goods.map(({ name, price, art }) => (
          <div className="order-item" key={name} data-mv-piece>
            <svg viewBox="0 0 40 42" aria-hidden="true">
              {art}
            </svg>
            <span>{name}</span>
            <b>${price}</b>
          </div>
        ))}
        <label className="order-item order-gift" data-mv-piece>
          <input type="checkbox" checked={gift} onChange={(e) => wrap(e.target.checked)} />
          Add gift wrap
        </label>
        <input className="order-code" aria-label="Discount code" placeholder="Discount code" data-mv-piece />
        <div className="order-total" data-mv-piece>
          Total <b>${gift ? 163 : 158}</b>
        </div>
        <button className="order-pay" ref={pay} onClick={() => hit(power)} data-mv-piece>
          Pay ${gift ? 163 : 158}
        </button>
      </div>
      <div
        className="arsenal"
        ref={arsenal}
        role="group"
        aria-label="Powers"
        style={{ '--n': list.length > 9 ? Math.ceil(list.length / 2) : list.length } as CSSProperties}
      >
        {list.map((p) => (
          <button
            key={p}
            style={toneOf(p)}
            aria-pressed={p === power}
            onClick={() => {
              pick(p)
              hit(p)
            }}
          >
            <PowerIcon power={p} />
            <span>{themes[p].name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
