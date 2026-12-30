'use client'
import { useEffect, useRef, useState, type ReactNode, type ComponentProps } from 'react'
import { Check, Copy, X, ChevronDown, Layers3 } from 'lucide-react'
import { collections, themes, type Power, type Universe } from '@multiverse-ui/react'
import { usePrefs } from './state'

export function Tool({
  label,
  children,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button type="button" title={label} aria-label={label} className={'tool ' + className} {...props}>
      {children}
    </button>
  )
}
export function CopyAction({
  get,
  children,
  label = 'Copy code',
  icon = <Copy />,
  tip,
  text = false,
}: {
  get: () => string
  children?: ReactNode
  label?: string
  icon?: ReactNode
  tip?: string
  text?: boolean
}) {
  const [status, update] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(get())
      update('Copied!')
    } catch {
      update('Copy failed')
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => update(''), 1650)
  }
  return (
    <Tool
      label={label}
      title={tip ? undefined : label}
      data-tip={status ? undefined : tip}
      className={`copy ${text ? 'action' : ''}`}
      onClick={copy}
    >
      {children}
      {status === 'Copied!' ? <Check className="pop" /> : icon}
      {text && (status ? <span role="status">{status}</span> : label)}
      {!text && status && (
        <span role="status" className="copied">
          {status}
        </span>
      )}
    </Tool>
  )
}
export function CopyPrompt({ label, ...props }: Omit<ComponentProps<typeof CopyAction>, 'icon' | 'tip'>) {
  return (
    <CopyAction
      label={label ?? 'Copy prompt'}
      icon={<img src="/agent.svg" width={22} height={22} alt="" />}
      tip={label ?? 'Copy prompt for your agent'}
      {...props}
    />
  )
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const dlg = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dlg.current!
    el.showModal()
    // Opening a dialog focuses its first button, which is Close. A search field should win.
    el.querySelector<HTMLElement>('[data-first]')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dlg}
      aria-label={title}
      className={'modal ' + (wide ? 'wide' : '')}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dlg.current) close()
      }}
    >
      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2>{title}</h2>
          <Tool label="Close" onClick={close}>
            <X />
          </Tool>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function PowerSelect({
  universe,
  value,
  onChange,
}: {
  universe: Universe
  value: Power | 'mixed'
  onChange: (p: Power | 'mixed') => void
}) {
  return (
    <label className="select-power">
      <Layers3 size={17} />
      <select
        aria-label="Power collection"
        value={value}
        onChange={(e) => onChange(e.target.value as Power | 'mixed')}
      >
        <option value="mixed">Mixed powers</option>
        {collections[universe].map((p) => (
          <option value={p} key={p}>
            {themes[p].name}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
export function Code({ code, prompt }: { code: string; prompt?: () => string }) {
  return (
    <div className="source">
      <div className="source-tools">
        <CopyAction get={() => code} />
        {prompt && <CopyPrompt get={prompt} />}
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}
export function GlobalPower() {
  const { universe, power, set } = usePrefs()
  return <PowerSelect universe={universe} value={power} onChange={(power) => set({ power })} />
}
