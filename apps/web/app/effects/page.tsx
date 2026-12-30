'use client'
import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { CopyAction, CopyPrompt, GlobalPower, Tool } from '../Common'
import { Intro, PowerIcon, UniverseBar, toneOf } from '../Gallery'
import { agentPrompt } from '../prompt'
import { usePrefs, settings } from '../state'
import {
  collections,
  emit,
  loadBurst,
  resolve,
  themes,
  unleash,
  words,
  type BurstPlayer,
  type Power,
  type Settings,
} from '@multiverse-ui/react'
import { Expand, RotateCcw, Sparkles, Type } from 'lucide-react'

const Lettering = dynamic(() => import('../Lettering'))
const KEY = 68
/** The moment each preview rests on, as a share of the burst. Most look best at 0.3. */
const POSE: Partial<Record<Power, number>> = { 'poison-garden': 0.54, 'fear-toxin': 0.47 }

function EffectCard({ index: i, options: o }: { index: number; options: Settings }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const under = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const play = useRef(() => {})
  const rest = useRef(() => {})
  const { name } = themes[o.power]
  const look = JSON.stringify(o)

  // The preview is the burst itself, drawn on the card. It rests on one drawing and plays on request.
  useEffect(() => {
    const stage = trigger.current!,
      layers = [
        [under.current!, 'back'],
        [over.current!, 'front'],
      ] as const
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let burst: BurstPlayer | undefined,
      frame = 0,
      gone = false,
      introduced = false,
      wait = 0
    const draw = (ms: number) => {
      const { clientWidth: w, clientHeight: h } = stage
      if (!w || !h) return
      const ratio = Math.min(2, devicePixelRatio),
        k = Math.min(1, h / 270)
      for (const [canvas, layer] of layers) {
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
          canvas.width = Math.round(w * ratio)
          canvas.height = Math.round(h * ratio)
        }
        const c = canvas.getContext('2d')
        if (!c) continue
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.clearRect(0, 0, canvas.width, canvas.height)
        c.setTransform(k * ratio, 0, 0, k * ratio, (w / 2) * ratio, (h / 2) * ratio)
        burst?.draw(c, ms, { box: [KEY / k, KEY / k], layer, seed: i + 1.3 })
      }
    }
    const pose = () => {
      clearTimeout(wait)
      wait = 0
      cancelAnimationFrame(frame)
      frame = 0
      if (burst) draw(burst.duration * (POSE[o.power] ?? 0.3))
    }
    play.current = () => {
      if (!burst || frame || (introduced && wait) || calm.matches) return
      introduced = true
      clearTimeout(wait)
      wait = 0
      const { duration } = burst
      let start = 0
      const step = (now: number) => {
        start ||= now
        if (now - start > duration + 160) return pose()
        draw(now - start)
        frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
    // The real burst takes over on a click, so the preview steps aside until it ends.
    rest.current = () => {
      if (!burst || calm.matches) return
      introduced = true
      clearTimeout(wait)
      cancelAnimationFrame(frame)
      frame = 0
      draw(-1)
      wait = window.setTimeout(pose, burst.duration)
    }
    const size = new ResizeObserver(() => frame || pose())
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          if (frame || wait) pose()
        } else if (!introduced && !calm.matches && entry.intersectionRatio >= 0.6) {
          wait = window.setTimeout(() => play.current(), 120 + (i % 4) * 130)
        }
      },
      { threshold: [0, 0.6] },
    )
    void loadBurst(JSON.parse(look))
      .then((loaded) => {
        if (gone) return
        burst = loaded
        pose()
        size.observe(stage)
        seen.observe(stage)
      })
      .catch(() => {})
    return () => {
      gone = true
      clearTimeout(wait)
      cancelAnimationFrame(frame)
      size.disconnect()
      seen.disconnect()
    }
  }, [look, i, o.power])

  const code = `import { emit } from '@multiverse-ui/react/effects'

const options = ${JSON.stringify(o, null, 2)}
const button = document.querySelector('button[data-effect="${o.power}"]') ?? document.querySelector('button')
button?.addEventListener('click', event => {
  const box = button.getBoundingClientRect()
  emit({
    x: event.detail ? event.clientX : box.left + box.width / 2,
    y: event.detail ? event.clientY : box.top + box.height / 2,
    // The burst opens around a space of this width and height.
    box: [${KEY}, ${KEY}],
    target: button,
    phase: 'release'
  }, options)
})`
  return (
    <article className="demo" data-mv-piece>
      <button
        ref={trigger}
        className="stage fx-stage"
        data-universe={o.universe}
        style={toneOf(o.power)}
        aria-label={'Play ' + name}
        onPointerEnter={(e) => e.pointerType === 'mouse' && play.current()}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && play.current()}
        onClick={(e) => {
          const el = e.currentTarget,
            b = el.getBoundingClientRect()
          rest.current()
          emit(
            {
              x: e.detail ? e.clientX : b.x + b.width / 2,
              y: e.detail ? e.clientY : b.y + b.height / 2,
              box: [KEY, KEY],
              target: el,
              phase: 'release',
            },
            o,
          )
        }}
      >
        <canvas ref={under} aria-hidden="true" />
        <span className="fx-key">
          <PowerIcon power={o.power} />
        </span>
        <canvas ref={over} aria-hidden="true" />
      </button>
      <div className="caption">
        <div>
          <h2>{name}</h2>
          <p>Click the picture</p>
        </div>
        <div className="tools">
          <Tool label="Replay animation" onClick={() => trigger.current?.click()}>
            <RotateCcw />
          </Tool>
          <Tool
            label="Hit the whole page"
            onClick={() => {
              const card = trigger.current!,
                b = card.getBoundingClientRect()
              void unleash(card.closest<HTMLElement>('.grid-cards')!, o, {
                x: b.x + b.width / 2,
                y: b.y + b.height / 2,
              })
            }}
          >
            <Expand />
          </Tool>
          <CopyAction get={() => code} />
          <CopyPrompt
            get={() =>
              agentPrompt(code, {
                kind: 'effect',
                options: o,
                svg: trigger.current!.querySelector('svg')!.outerHTML,
              })
            }
          />
        </div>
      </div>
    </article>
  )
}

export default function Effects() {
  const [mode, set] = useState('Comic Lettering')
  const s = usePrefs()
  return (
    <>
      <Intro title="Visual" accent="Effects">
        <p>Play a burst, hit the page with it, or animate a word.</p>
        <div className="counts">
          <Type />
          {words.length} animated words <span />
          <Sparkles />
          {Object.keys(themes).length} power effects
        </div>
      </Intro>
      <UniverseBar />
      <div className="filters">
        <div className="categories">
          {['Comic Lettering', 'Standalone effects'].map((title) => (
            <button key={title} aria-pressed={title === mode} onClick={() => set(title)}>
              {title}
            </button>
          ))}
        </div>
        <GlobalPower />
      </div>
      {mode === 'Comic Lettering' ? (
        <Lettering options={{ ...settings(s), power: s.power === 'mixed' ? undefined : s.power }} />
      ) : (
        <section className="grid-cards">
          {collections[s.universe].map((power, i) =>
            s.power === 'mixed' || s.power === power ? (
              <EffectCard key={power} index={i} options={resolve({ ...settings(s), power })} />
            ) : null,
          )}
        </section>
      )}
    </>
  )
}
