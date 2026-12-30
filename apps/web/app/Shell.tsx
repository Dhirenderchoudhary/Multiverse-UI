'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Menu,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  SlidersHorizontal,
  ArrowUpRight,
  Search,
  Shuffle,
} from 'lucide-react'
import { components, emit, themes, type Power } from '@multiverse-ui/react'
import { levels, powers, usePrefs, settings } from './state'
import { Tool, Modal } from './Common'

const links = [
  ['/', 'Gallery'],
  ['/effects', 'Effects'],
  ['/playground', 'Playground'],
  ['/docs', 'Documentation'],
]
const repo = process.env.NEXT_PUBLIC_REPOSITORY_URL || 'https://github.com/Dhirenderchoudhary/Multiverse-UI'
function GitHub() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .7C5.6.7.5 5.9.5 12.3c0 5.1 3.3 9.5 7.9 11 .6.1.8-.3.8-.6v-2.2c-3.2.7-3.9-1.3-3.9-1.3-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.2.8-1.5-2.6-.3-5.3-1.3-5.3-5.8 0-1.2.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.2 5.2 18.2 5.5 18.2 5.5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3c0 .3.2.7.8.6a11.6 11.6 0 0 0 7.8-11C23.6 5.9 18.4.7 12 .7Z" />
    </svg>
  )
}
function Preferences() {
  const s = usePrefs()
  return (
    <div className="settings stack">
      <label>
        Effect intensity
        <select value={s.intensity} onChange={(e) => s.set({ intensity: +e.target.value })}>
          {Object.entries(levels).map(([k, v]) => (
            <option value={v} key={v}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <label>
        Reduced flashing
        <input
          type="checkbox"
          checked={s.reducedFlash}
          onChange={(e) => s.set({ reducedFlash: e.target.checked })}
        />
      </label>
      <label>
        Interaction audio
        <input type="checkbox" checked={s.sound} onChange={(e) => s.set({ sound: e.target.checked })} />
      </label>
      <label>
        Volume
        <input
          type="range"
          value={s.volume}
          min={0}
          max={1}
          step={0.01}
          onChange={(e) => s.set({ volume: +e.target.value })}
        />
      </label>
      <label>
        <span className="inline-flex gap-2 items-center">
          <Shuffle size={16} />
          Chaos mode
        </span>
        <select
          value={s.chaos ?? ''}
          onChange={(e) => s.set({ chaos: (e.target.value || undefined) as Power | undefined })}
        >
          <option value="">Off</option>
          {powers.map((p) => (
            <option key={p} value={p}>
              + {themes[p].name}
            </option>
          ))}
        </select>
      </label>
      <p className="note">Chaos mode layers a second power over every interaction.</p>
    </div>
  )
}
function Commands({ close }: { close: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [i, select] = useState(0)
  const items = [...links, ...components.map((c) => ['/?component=' + c.id, c.name])].filter(([, title]) =>
    title.toLowerCase().includes(query.toLowerCase()),
  )
  const go = (path: string) => {
    close()
    router.push(path)
  }
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    list.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }, [i])
  return (
    <>
      <label className="search">
        <Search />
        <input
          data-first
          placeholder="Search components and pages"
          aria-label="Commands"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            select(0)
          }}
          onKeyDown={(e) => {
            if (!items.length) return
            if (e.key === 'Enter') go(items[i][0])
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              select((i + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length)
            }
          }}
        />
      </label>
      <div className="commands" ref={list}>
        {items.map(([path, name], j) => (
          <button key={path} data-active={i === j} onClick={() => go(path)}>
            {name}
            <ArrowUpRight size={15} />
          </button>
        ))}
        {!items.length && <p>No matching components</p>}
      </div>
    </>
  )
}
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname()
  const s = usePrefs()
  const [modal, open] = useState('')
  const close = () => open('')
  useEffect(() => {
    usePrefs.persist.rehydrate()
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) open('Command menu')
      }
    }
    let last = 0,
      x = 0,
      y = 0
    function trail(e: PointerEvent) {
      const current = usePrefs.getState()
      if (
        e.pointerType !== 'mouse' ||
        !current.intensity ||
        e.timeStamp - last < 45 ||
        (e.target instanceof Element && e.target.closest('.mv-root'))
      )
        return
      const dt = e.timeStamp - last,
        dx = e.clientX - x,
        dy = e.clientY - y
      if (dt < 130 && Math.hypot(dx, dy) > 14)
        emit(
          { x: e.clientX, y: e.clientY, vx: dx / dt, vy: dy / dt, phase: 'trail' },
          {
            ...settings(current),
            particles: 3,
            sound: false,
            chaos: undefined,
            intensity: current.intensity * 0.4,
          },
        )
      last = e.timeStamp
      x = e.clientX
      y = e.clientY
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointermove', trail)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointermove', trail)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.dark = String(s.dark)
    document.documentElement.dataset.world = s.universe
    document.documentElement.dataset.off = String(!s.intensity)
  }, [s.dark, s.universe, s.intensity])
  const nav = links.map(([href, title]) => (
    <Link key={href} onClick={close} href={href} aria-current={path === href ? 'page' : undefined}>
      {title}
    </Link>
  ))
  return (
    <>
      <header className="header">
        <div className="wrap">
          <Link href="/" className="wordmark" aria-label="Multiverse UI home">
            <svg viewBox="0 0 50 36" aria-hidden="true">
              <path fill="currentColor" d="M0 34 11 2H22L23 16 34 2H48L37 34H27L33 17 18 35H16L14 16 8 34Z" />
              <path
                d="M23 1 17 18H22L16 35 34 13H28L37 1Z"
                fill="var(--accent)"
                stroke="var(--panel)"
                strokeWidth="1.4"
              />
            </svg>
            <span>
              MULTIVERSE <b>UI</b>
            </span>
          </Link>
          <nav className="nav">{nav}</nav>
          <div className="tools">
            <Tool label="GitHub" onClick={() => open('Source code')} className="github">
              <GitHub />
            </Tool>
            <Tool
              label="Search everything"
              title="Search everything (Ctrl K)"
              className="finder"
              onClick={() => open('Command menu')}
            >
              <Search />
            </Tool>
            <span className="divider" />
            <Tool
              label={s.sound ? 'Mute sound' : 'Enable sound'}
              aria-pressed={s.sound}
              onClick={(e) => {
                s.set({ sound: !s.sound })
                if (!s.sound)
                  emit({ x: e.clientX, y: e.clientY, phase: 'release' }, { ...settings(s), sound: true })
              }}
            >
              {s.sound ? <Volume2 /> : <VolumeX />}
            </Tool>
            <Tool label={s.dark ? 'Light theme' : 'Dark theme'} onClick={() => s.set({ dark: !s.dark })}>
              {s.dark ? <Sun /> : <Moon />}
            </Tool>
            <Tool
              label="Effect settings"
              className={s.chaos ? 'on' : ''}
              onClick={() => open('Effect settings')}
            >
              <SlidersHorizontal />
            </Tool>
            <Tool label="Navigation" className="hamburger" onClick={() => open('Menu')}>
              <Menu />
            </Tool>
          </div>
        </div>
      </header>
      <main className="wrap">{children}</main>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === 'Menu' ? (
            <nav className="stack">
              {nav}
              <button className="action" onClick={() => open('Command menu')}>
                Command menu
              </button>
              <button className="action" onClick={() => open('Source code')}>
                GitHub
              </button>
            </nav>
          ) : modal === 'Source code' ? (
            <div className="stack">
              <a className="action" href={repo} target="_blank" rel="noreferrer">
                <GitHub />
                Multiverse UI on GitHub <ArrowUpRight />
              </a>
              <a
                className="action"
                href="https://github.com/Dhirenderchoudhary"
                target="_blank"
                rel="noreferrer"
              >
                <GitHub />
                @Dhirenderchoudhary <ArrowUpRight />
              </a>
              <Link href="/docs" onClick={close}>
                Installation instructions
              </Link>
            </div>
          ) : modal === 'Command menu' ? (
            <Commands close={close} />
          ) : (
            <Preferences />
          )}
        </Modal>
      )}
    </>
  )
}
