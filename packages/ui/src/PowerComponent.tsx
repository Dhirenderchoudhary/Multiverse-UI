'use client'
import { useState, type ComponentProps, type ComponentType } from 'react'
import { PowerSurface } from './interaction'
import { components } from './controls/registry'
import { resolve } from './themes'
import type { EffectOptions } from './types'

type Entry = (typeof components)[number]
export type ComponentId = Entry['id']
export type PowerComponentProps<I extends ComponentId> = EffectOptions & {
  id: I
  componentProps?: Omit<ComponentProps<Extract<Entry, { id: I }>['Component']>, 'options'>
}
function InteractiveIndicator({
  id,
  children: Child,
  options,
}: {
  id: ComponentId
  children: ComponentType<{ options?: EffectOptions }>
  options: EffectOptions
}) {
  const [n, set] = useState(0)
  const props =
    id === 'avatar'
      ? { status: n % 2 ? 'away' : 'online', caption: n % 2 ? 'Away' : 'Online' }
      : id === 'badge'
        ? { count: n || undefined }
        : id === 'loading-spinner'
          ? { label: n % 2 ? 'Paused' : 'Loading' }
          : { value: ((id === 'progress-bar' ? 64 : 72) + n * 12) % 101 }
  const action =
    id === 'avatar'
      ? 'Change status'
      : id === 'badge'
        ? 'Add notification'
        : id === 'loading-spinner'
          ? n % 2
            ? 'Resume loading'
            : 'Pause loading'
          : 'Advance progress'
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={action}
      className="mv-advance"
      data-frozen={id === 'loading-spinner' && n % 2 === 1}
      onClick={() => set(n + 1)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          e.currentTarget.click()
        }
      }}
    >
      <Child options={options} {...props} />
    </div>
  )
}
export function PowerComponent<I extends ComponentId>({
  id,
  componentProps,
  ...options
}: PowerComponentProps<I>) {
  const entry = components.find((item) => item.id === id)
  if (!entry) throw new Error('Unknown Multiverse UI component: ' + id)
  const Component = entry.Component as ComponentType<{ options?: EffectOptions }>
  const demo =
    !componentProps &&
    ['avatar', 'badge', 'progress-bar', 'circular-progress', 'loading-spinner'].includes(id)
  return (
    <PowerSurface options={options}>
      {demo ? (
        <InteractiveIndicator key={id} id={id} options={resolve(options)}>
          {Component}
        </InteractiveIndicator>
      ) : (
        <Component {...componentProps} options={resolve(options)} />
      )}
    </PowerSurface>
  )
}
