'use client'
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowUp,
  Atom,
  Bolt,
  Check,
  CircleDot,
  Flame,
  Heart,
  LayoutGrid,
  Link2,
  Maximize2,
  Orbit,
  RotateCcw,
  Search,
  Swords,
  Waves,
  Wind,
  X,
  Zap,
  Globe,
  Sparkles,
  Sun,
  Hexagon,
  Shield,
  Split,
  Frown,
  Star,
  PawPrint,
  Bug,
  FlameKindling,
  Snowflake,
  Flower2,
  BowArrow,
  Ghost,
  HandFist,
  Hourglass,
  Cog,
  MoonStar,
} from 'lucide-react'
import {
  collections,
  components,
  emit,
  portal,
  PowerComponent,
  themes,
  universes,
  universeOf,
  type Power,
  type Universe,
  type EffectOptions,
} from '@multiverse-ui/react'
import { HeroArt, HeroScene } from './Hero'
import { Arena } from './Arena'
import { GlobalPower, Tool, CopyAction, CopyPrompt, Modal, Code } from './Common'
import { agentPrompt } from './prompt'
import { universeKeys, settings, useBrowse, usePrefs, snippet, powers, type Entry } from './state'

const categories = [
  'All',
  'Buttons',
  'Inputs',
  'Sliders',
  'Navigation',
  'Feedback',
  'Loaders',
  'Cards',
  'Gear',
]
const icons = {
  marvel: [
    Atom,
    Zap,
    Orbit,
    Globe,
    CircleDot,
    Flame,
    Hexagon,
    Sparkles,
    Bolt,
    Star,
    PawPrint,
    Bug,
    FlameKindling,
  ],
  dc: [Shield, Zap, Hexagon, Sun, Swords, Waves, Frown, Flame, Snowflake, Flower2, BowArrow, Ghost],
  anime: [
    Wind,
    Flame,
    Waves,
    Orbit,
    Sparkles,
    Swords,
    Swords,
    Hexagon,
    Zap,
    Bolt,
    Atom,
    Globe,
    HandFist,
    Hourglass,
    Cog,
    MoonStar,
  ],
}
/** Near-black powers light their panel with the second colour, otherwise it would have none. */
const inky: Power[] = ['dark-vigilante', 'symbiote', 'bleach']
const inkOf = (power: Power) => themes[power][inky.includes(power) ? 'secondary' : 'primary']
export const toneOf = (power: Power) => ({ '--tone': inkOf(power) }) as CSSProperties
function iconOf(power: Power) {
  const u = universeOf(power)
  return icons[u][(collections[u] as readonly Power[]).indexOf(power)]
}
export function PowerIcon({ power }: { power: Power }) {
  const Icon = iconOf(power)
  return <Icon strokeWidth={2.6} />
}
function PowerLabel({ power }: { power: Power }) {
  const Icon = iconOf(power)
  const look = { size: 16, strokeWidth: 2.6, color: themes[power].primary }
  const label = 'Copy icon prompt for ' + themes[power].name
  function prompt() {
    const name = Icon.displayName!
    const code = `import { ${name} } from "lucide-react"

export default function PowerIcon() {
  return <${name} size={${look.size}} strokeWidth={${look.strokeWidth}} color="${look.color}" aria-hidden="true" />
}`
    return agentPrompt(code, { kind: 'icon', name, power, ...look })
  }
  return (
    <span className="power-label" style={toneOf(power)}>
      <CopyPrompt key={power} label={label} get={prompt}>
        <Icon {...look} style={{ stroke: inkOf(power) }} />
        {themes[power].name}
        <span className="icon-prompt">Icon prompt</span>
      </CopyPrompt>
    </span>
  )
}

/** Changes the universe, with the portal opening from the button that was pressed. */
function useTravel() {
  const prefs = usePrefs()
  return (u: Universe) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    if (u !== prefs.universe) {
      prefs.set({ universe: u, power: 'mixed' })
      if (!prefs.reducedFlash) portal(b.x + b.width * 0.6, b.y + b.height * 0.5, u, prefs.intensity)
    }
    emit(
      {
        x: e.detail ? e.clientX : b.x + b.width * 0.6,
        y: e.detail ? e.clientY : b.y + b.height * 0.5,
        phase: 'release',
      },
      settings({ ...prefs, universe: u, power: 'mixed' }),
    )
  }
}
export function UniverseBar() {
  const prefs = usePrefs()
  const travel = useTravel()
  const reduced = useReducedMotion()
  return (
    <div className="universes" role="group" aria-label="Universe">
      {universeKeys.map((u, i) => (
        <button
          key={u}
          data-mv-piece
          data-world={u}
          aria-label={universes[u]}
          aria-pressed={prefs.universe === u}
          onClick={travel(u)}
        >
          <span className="banner">
            <span style={{ backgroundPositionY: i * 50 + '%' }} />
          </span>
          <span className="banner-name">{universes[u]}</span>
          {prefs.universe === u && (
            <motion.span
              layoutId="selected-world"
              className="chosen"
              transition={
                reduced || !prefs.intensity
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 490, damping: 32 }
              }
            >
              <Check strokeWidth={3.7} />
            </motion.span>
          )}
        </button>
      ))}
    </div>
  )
}
export function Intro({ title, accent, children }: { title: string; accent: string; children: ReactNode }) {
  const s = usePrefs()
  const reduce = useReducedMotion()
  return (
    <div className="intro">
      <HeroScene universe={s.universe} />
      <div>
        <h1>
          {title} <em>{accent}</em>
        </h1>
        {children}
      </div>
      <button
        className="pow"
        title="Play impact"
        aria-label="Play comic impact"
        onClick={(e) => {
          const el = e.currentTarget,
            b = el.getBoundingClientRect()
          if (!reduce && s.intensity)
            el.animate(
              [
                { scale: 1 },
                { scale: 0.75, rotate: '-6deg', offset: 0.13 },
                { scale: 1.14, rotate: '4deg', offset: 0.32 },
                { scale: 1 },
              ],
              { duration: 490, easing: 'ease-out' },
            )
          emit(
            {
              x: e.detail ? e.clientX : b.x + b.width / 2,
              y: e.detail ? e.clientY : b.y + b.height / 2,
              phase: 'release',
              held: 550,
            },
            { ...settings(s), radius: 150 },
          )
        }}
      >
        <HeroArt universe={s.universe} />
      </button>
    </div>
  )
}
function Preview({ entry, options }: { entry: Entry; options: EffectOptions }) {
  return <PowerComponent id={entry.id} {...options} />
}
function replay(el: HTMLElement | null, o: EffectOptions) {
  if (!el) return
  const target = el.querySelector<HTMLElement>('.mv-root') ?? el
  const b = target.getBoundingClientRect()
  if (o.intensity && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    target.animate(
      [{ scale: 1 }, { scale: 0.8, rotate: '-5deg' }, { scale: 1.12, rotate: '3deg' }, { scale: 1 }],
      { duration: 460 },
    )
  const box: [number, number] | undefined = b.width < 250 && b.height < 110 ? [b.width, b.height] : undefined
  emit({ phase: 'release', x: b.x + b.width / 2, y: b.y + b.height / 2, target, held: 420, box }, o)
}
function Demo({ entry, options, expand }: { entry: Entry; options: EffectOptions; expand: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { favorites, set } = usePrefs()
  const liked = favorites.includes(entry.id)
  function favorite(e: React.MouseEvent) {
    set({ favorites: liked ? favorites.filter((id) => id !== entry.id) : favorites.concat(entry.id) })
    if (!liked)
      emit(
        { x: e.clientX, y: e.clientY, phase: 'release' },
        { ...options, power: 'chaos-magic', particles: 18, radius: 54 },
      )
  }
  return (
    <article className="demo" data-mv-piece data-id={entry.id} style={toneOf(options.power!)}>
      <div className="stage" data-universe={options.universe} style={toneOf(options.power!)} ref={ref}>
        <PowerLabel power={options.power!} />
        <Tool
          label={(liked ? 'Unfavorite ' : 'Favorite ') + entry.name}
          className="fave"
          onClick={favorite}
          aria-pressed={liked}
        >
          <Heart fill={liked ? 'currentColor' : 'none'} />
        </Tool>
        <Preview entry={entry} options={options} />
      </div>
      <div className="caption">
        <div>
          <h2 className="opens" onClick={expand}>
            {entry.name}
          </h2>
          <p>{entry.hint}</p>
        </div>
        <div className="tools">
          <Tool label="Replay animation" onClick={() => replay(ref.current, options)}>
            <RotateCcw />
          </Tool>
          <Tool label="Expand preview" onClick={expand}>
            <Maximize2 />
          </Tool>
          <CopyAction get={() => snippet(entry.id, options)} />
          <CopyPrompt
            get={() => agentPrompt(snippet(entry.id, options), { kind: 'component', entry, options })}
          />
        </div>
      </div>
    </article>
  )
}
function Expanded({ entry, options, close }: { entry: Entry; options: EffectOptions; close: () => void }) {
  const [compare, toggle] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const url = '?component=' + entry.id + '&power=' + options.power
  const code = snippet(entry.id, options)
  const previews = compare
    ? universeKeys.map((universe): EffectOptions => ({
        ...options,
        universe,
        power: options.universe === universe ? options.power : collections[universe][0],
      }))
    : [options]
  return (
    <Modal title={entry.name} close={close} wide={compare}>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className="action" aria-pressed={compare} onClick={() => toggle(!compare)}>
          <Split />
          Compare
        </button>
        <Tool
          className="action"
          label="Replay animation"
          onClick={() =>
            container.current
              ?.querySelectorAll<HTMLElement>('.stage')
              .forEach((el, i) => replay(el, previews[i]))
          }
        >
          <RotateCcw />
        </Tool>
        <CopyAction icon={<Link2 />} label="Share component" get={() => location.origin + '/' + url} />
        <Link className="action ml-auto" href={'/playground' + url}>
          Playground
        </Link>
      </div>
      <div className="comparison" ref={container}>
        {previews.map((o) => (
          <div className="stage" key={o.universe} data-universe={o.universe} style={toneOf(o.power!)}>
            <PowerLabel power={o.power!} />
            {compare && <strong>{universes[o.universe!]}</strong>}
            <Preview entry={entry} options={o} />
          </div>
        ))}
      </div>
      <p className="note my-3">{entry.hint}</p>
      <Code code={code} prompt={() => agentPrompt(code, { kind: 'component', entry, options })} />
    </Modal>
  )
}
export function SharedPreview() {
  const params = useSearchParams()
  const s = usePrefs()
  const id = params.get('component')
  const entry = components.find((c) => c.id === id)
  const p = powers.find((p) => p === params.get('power'))
  if (!entry) return null
  const o = settings(s, components.indexOf(entry))
  return (
    <Expanded
      key={id}
      entry={entry}
      options={p ? { ...o, power: p, universe: universeOf(p) } : o}
      close={() => history.replaceState(null, '', '/')}
    />
  )
}
const made: Record<Universe, string> = {
  marvel: 'Swing it. Snap it. Slam it.',
  dc: 'Light it up. Crack it. Charge it.',
  anime: 'Draw it. Crank it. Scan it.',
}
const isHome = (entry: Entry, u: Universe) => 'signature' in entry && universeOf(entry.signature) === u
/** "9 sliders", "1 button", "6 gear controls for \"ring\"". */
function tally(n: number, kind: string, words: string) {
  const name = kind === 'All' ? 'controls' : kind.toLowerCase() + (kind.endsWith('s') ? '' : ' controls')
  return `${n} ${n === 1 ? name.slice(0, -1) : name}${words ? ` for “${words}”` : ''}`
}
export function Gallery() {
  const s = usePrefs()
  const { category, search, faves } = useBrowse()
  const filter = (category: string) => useBrowse.setState({ category })
  const query = (search: string) => useBrowse.setState({ search })
  const onlyFaves = (faves: boolean) => useBrowse.setState({ faves })
  const clear = () => useBrowse.setState({ category: 'All', search: '', faves: false })
  const input = useRef<HTMLInputElement>(null),
    mark = useRef<HTMLDivElement>(null),
    dock = useRef<HTMLDivElement>(null),
    results = useRef<HTMLDivElement>(null)
  const travel = useTravel()
  const reduced = useReducedMotion()
  // Once the filters stick to the top of the window, they also carry the universes.
  const [stuck, stick] = useState(false)
  useEffect(() => {
    // The area reaches far below the window, so only leaving through the top counts, however fast.
    const watch = new IntersectionObserver(([e]) => stick(!e.isIntersecting), {
      rootMargin: '0px 0px 1000000px 0px',
    })
    watch.observe(mark.current!)
    return () => watch.disconnect()
  }, [])
  // A new filter starts at its first result, wherever the last one was scrolled to.
  const shown = useRef(category + faves + search)
  useEffect(() => {
    const next = category + faves + search
    if (shown.current === next) return
    shown.current = next
    const top = results.current!.getBoundingClientRect().top - dock.current!.offsetHeight - 18
    if (top < 0) scrollBy({ top, behavior: 'instant' })
  }, [category, faves, search])
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !document.querySelector('dialog[open]') &&
        !(e.target as HTMLElement).matches('input,select,textarea,[contenteditable]')
      ) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])
  const visible = components.flatMap((entry, i) => {
    const options = settings(s, i)
    const text = [
      entry.name,
      entry.id.replaceAll('-', ' '),
      entry.category,
      themes[options.power!].name,
    ].join(' ')
    return (category === 'All' || category === entry.category) &&
      (!faves || s.favorites.includes(entry.id)) &&
      text.toLowerCase().includes(search.trim().toLowerCase())
      ? [{ entry, options }]
      : []
  })
  const words = search.trim()
  const filtered = category !== 'All' || faves || !!words
  const home = visible.filter(({ entry }) => isHome(entry, s.universe))
  const card = ({ entry, options }: (typeof visible)[number]) => (
    <Demo
      key={entry.id}
      entry={entry}
      options={options}
      expand={() => history.pushState(null, '', '?component=' + entry.id + '&power=' + options.power)}
    />
  )
  return (
    <>
      <Arena />
      <UniverseBar />
      <div ref={mark} />
      <div className="filters dock" data-stuck={stuck || undefined} data-mv-piece ref={dock}>
        {stuck && (
          <div className="dock-worlds" role="group" aria-label="Switch universe">
            {universeKeys.map((u, i) => (
              <button
                key={u}
                aria-label={'Switch to ' + universes[u]}
                aria-pressed={s.universe === u}
                onClick={travel(u)}
                style={{ backgroundPositionY: i * 50 + '%' }}
              >
                {universes[u]}
              </button>
            ))}
          </div>
        )}
        <GlobalPower />
        <div className="categories" aria-label="Categories">
          {categories.map((cat) => (
            <button key={cat} aria-pressed={category === cat} onClick={() => filter(cat)}>
              {cat === 'All' && <LayoutGrid size={15} />}
              {cat}
            </button>
          ))}
          <Link href="/effects">Effects</Link>
        </div>
        <div className="filters-end">
          <Tool
            label="Favorites"
            aria-pressed={faves}
            className="favorites"
            onClick={() => onlyFaves(!faves)}
          >
            <Heart fill={faves ? 'currentColor' : 'none'} />
          </Tool>
          <label className="search">
            <Search />
            <input
              placeholder="Search..."
              aria-label="Search components"
              value={search}
              ref={input}
              onChange={(e) => query(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') query('')
              }}
            />
            {search ? (
              <Tool label="Clear search" onClick={() => query('')}>
                <X />
              </Tool>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          {stuck && (
            <Tool
              label="Back to top"
              className="favorites"
              onClick={() => scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}
            >
              <ArrowUp />
            </Tool>
          )}
        </div>
      </div>
      <div data-mv-scene="hold" ref={results}>
        {filtered && !!visible.length && (
          <div className="gallery-head found" data-mv-piece>
            <h2 role="status">{tally(visible.length, faves ? 'Favorites' : category, words)}</h2>
            <button className="action" onClick={clear}>
              <X />
              Clear filters
            </button>
          </div>
        )}
        {!filtered && (
          <div className="gallery-head" data-mv-piece>
            <h2>{made[s.universe]}</h2>
            <p>Each one is a real form control. Grab it.</p>
          </div>
        )}
        {!!home.length && (
          <section className="gear-cards" aria-label="Gear">
            {home.map(card)}
          </section>
        )}
        {!filtered && (
          <div className="gallery-head" data-mv-piece>
            <h2>{components.length} controls that share the same powers</h2>
            <p>Click any of them. Hold a button down, or mash it five times, and the whole grid gets hit.</p>
          </div>
        )}
        <section className="grid-cards" aria-label="Components">
          {visible.filter((v) => !home.includes(v)).map(card)}
        </section>
      </div>
      {!visible.length && (
        <section className="empty">
          <Sparkles />
          <h2>
            {faves && !s.favorites.length ? 'Your favorites will appear here' : 'No matching components'}
          </h2>
          <p>{faves ? 'Tap a heart to save a component.' : 'Try a different name or category.'}</p>
          <button className="action" onClick={clear}>
            Show all components
          </button>
        </section>
      )}
    </>
  )
}
