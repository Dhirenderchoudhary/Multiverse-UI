import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import {
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  House,
  LayoutGrid,
  Moon,
  PanelLeft,
  Plus,
  Rocket,
  Search,
  Settings,
  User,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import {
  emit,
  roving,
  useAnchor,
  useControllable,
  useDialog,
  usePopoverOpen,
  useReducedMotion,
  vars,
  type ControlProps,
} from './shared'

export function SegmentedControl({
  label = 'View',
  items = ['Day', 'Week', 'Month'],
  value,
  defaultValue,
  onChange,
}: ControlProps & {
  label?: string
  items?: readonly string[]
  value?: string
  defaultValue?: string
  onChange?: (v: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue ?? items[0] ?? '', onChange)
  const name = useId()
  return (
    <div
      className="mv-c mv-seg"
      role="radiogroup"
      aria-label={label}
      style={vars({ '--i': Math.max(0, items.indexOf(v)), '--n': items.length })}
    >
      <span className="mv-seg-thumb" aria-hidden />
      {items.map((it) => (
        <label key={it} className="mv-seg-opt">
          <input
            type="radio"
            className="mv-native"
            name={name}
            value={it}
            checked={v === it}
            onChange={() => setV(it)}
          />
          <span>{it}</span>
        </label>
      ))}
    </div>
  )
}

export interface TabItem {
  id: string
  label: string
  content: ReactNode
}
const TABS: readonly TabItem[] = [
  {
    id: 'powers',
    label: 'Powers',
    content: 'Flight, heat vision and a sneeze that registers on seismographs.',
  },
  { id: 'stats', label: 'Stats', content: 'Strength 98 · Speed 87 · Wit 64 · Puns 100' },
  { id: 'lore', label: 'Lore', content: 'Born under a red sun, raised by two retired sidekicks in Ohio.' },
]

export function AnimatedTabs({
  label = 'Hero profile',
  items = TABS,
  value,
  defaultValue,
  onChange,
}: ControlProps & {
  label?: string
  items?: readonly TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue ?? items[0]?.id ?? '', onChange)
  const [dir, setDir] = useState(1)
  const [ink, setInk] = useState({ x: 0, w: 0 })
  const base = useId(),
    list = useRef<HTMLDivElement>(null)
  const i = Math.max(
    0,
    items.findIndex((t) => t.id === v),
  )
  useLayoutEffect(() => {
    const tabs = list.current?.querySelectorAll<HTMLElement>('[role=tab]')
    const measure = () => {
      const el = tabs?.[i]
      if (el) setInk({ x: el.offsetLeft, w: el.offsetWidth })
    }
    measure()
    const ro = new ResizeObserver(measure)
    tabs?.forEach((t) => ro.observe(t))
    return () => ro.disconnect()
  }, [i, items])
  const select = (n: number) => {
    const t = items[n]
    if (!t || n === i) return
    setDir(n > i ? 1 : -1)
    setV(t.id)
    emit(list.current, 'change')
  }
  return (
    <div className="mv-c mv-tabs" style={vars({ '--x': `${ink.x}px`, '--w': `${ink.w}px` })}>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        className="mv-tabs-list"
        onKeyDown={(e) => {
          const n = roving(e.key, i, items.length, 'ArrowLeft', 'ArrowRight')
          if (n === null) return
          e.preventDefault()
          select(n)
          list.current?.querySelectorAll<HTMLElement>('[role=tab]')[n]?.focus()
        }}
      >
        {items.map((t, k) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${base}t${k}`}
            aria-selected={k === i}
            aria-controls={`${base}p`}
            tabIndex={k === i ? 0 : -1}
            onClick={() => select(k)}
          >
            {t.label}
          </button>
        ))}
        <span className="mv-tabs-ink" aria-hidden />
      </div>
      <div
        key={v}
        role="tabpanel"
        id={`${base}p`}
        aria-labelledby={`${base}t${i}`}
        tabIndex={0}
        className="mv-tabs-panel"
        data-dir={dir > 0 ? 'next' : 'prev'}
      >
        {items[i]?.content}
      </div>
    </div>
  )
}

export interface NavItem {
  id: string
  label: string
  icon?: LucideIcon
  href?: string
  badge?: number
}
const NAV: readonly NavItem[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'issues', label: 'Issues', icon: BookOpen, badge: 3 },
  { id: 'heroes', label: 'Heroes', icon: User },
]

function NavEntry({ item, current, onPick }: { item: NavItem; current: boolean; onPick: () => void }) {
  const inner = (
    <>
      {item.icon && <item.icon aria-hidden />}
      <span className="mv-nav-text">{item.label}</span>
      {!!item.badge && (
        <span className="mv-nav-badge" aria-label={`${item.badge} new`}>
          {item.badge}
        </span>
      )}
    </>
  )
  return item.href ? (
    <a href={item.href} aria-current={current ? 'page' : undefined} onClick={onPick}>
      {inner}
    </a>
  ) : (
    <button type="button" aria-current={current ? 'page' : undefined} onClick={onPick}>
      {inner}
    </button>
  )
}

export function NavigationBar({
  label = 'Main',
  brand = 'Pow!',
  items = NAV,
  value,
  defaultValue,
  onNavigate,
}: ControlProps & {
  label?: string
  brand?: string
  items?: readonly NavItem[]
  value?: string
  defaultValue?: string
  onNavigate?: (item: NavItem) => void
}) {
  const [v, setV] = useControllable(value, defaultValue ?? items[0]?.id ?? '', undefined)
  const ref = useRef<HTMLElement>(null)
  return (
    <nav ref={ref} className="mv-c mv-nav" aria-label={label}>
      <span className="mv-nav-brand">{brand}</span>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <NavEntry
              item={it}
              current={it.id === v}
              onPick={() => {
                setV(it.id)
                onNavigate?.(it)
                emit(ref.current, 'change')
              }}
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}

const SIDE: readonly NavItem[] = [
  { id: 'dash', label: 'Dashboard', icon: LayoutGrid },
  { id: 'missions', label: 'Missions', icon: Rocket, badge: 4 },
  { id: 'team', label: 'Team', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function Sidebar({
  title = 'HQ',
  items = SIDE,
  value,
  defaultValue,
  collapsed,
  defaultCollapsed = false,
  onSelect,
  onCollapsedChange,
}: ControlProps & {
  title?: string
  items?: readonly NavItem[]
  value?: string
  defaultValue?: string
  collapsed?: boolean
  defaultCollapsed?: boolean
  onSelect?: (item: NavItem) => void
  onCollapsedChange?: (collapsed: boolean) => void
}) {
  const [v, setV] = useControllable(value, defaultValue ?? items[0]?.id ?? '', undefined)
  const [c, setC] = useControllable(collapsed, defaultCollapsed, onCollapsedChange)
  const listId = useId(),
    ref = useRef<HTMLElement>(null)
  return (
    <nav ref={ref} className="mv-c mv-side" aria-label={title} data-collapsed={c || undefined}>
      <div className="mv-side-head">
        <span className="mv-side-logo" aria-hidden>
          {title}
        </span>
        <button
          type="button"
          className="mv-side-toggle"
          aria-expanded={!c}
          aria-controls={listId}
          aria-label={c ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => {
            setC(!c)
            emit(ref.current, 'change')
          }}
        >
          <PanelLeft aria-hidden />
        </button>
      </div>
      <ul id={listId}>
        {items.map((it) => (
          <li key={it.id} title={c ? it.label : undefined}>
            <NavEntry
              item={it}
              current={it.id === v}
              onPick={() => {
                setV(it.id)
                onSelect?.(it)
                emit(ref.current, 'change')
              }}
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}

export interface Crumb {
  label: string
  href?: string
}
const CRUMBS: readonly Crumb[] = [
  { label: 'Home' },
  { label: 'Universes' },
  { label: 'Marvel' },
  { label: 'Avengers' },
  { label: 'Issue #1' },
]

export function Breadcrumbs({
  label = 'Breadcrumb',
  items = CRUMBS,
  maxVisible = 3,
  onNavigate,
}: ControlProps & {
  label?: string
  items?: readonly Crumb[]
  maxVisible?: number
  onNavigate?: (crumb: Crumb, index: number) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const list = useRef<HTMLOListElement>(null)
  const hidden = expanded ? 0 : Math.max(0, items.length - maxVisible)
  const shown = items.map((c, i) => ({ c, i })).filter(({ i }) => i === 0 || i > hidden)
  return (
    <nav className="mv-c mv-crumbs" aria-label={label}>
      <ol ref={list}>
        {shown.map(({ c, i }) => {
          const last = i === items.length - 1
          return (
            <Fragment key={i}>
              <li style={vars({ '--i': i })}>
                {last ? (
                  <span aria-current="page">{c.label}</span>
                ) : c.href ? (
                  <a href={c.href} data-i={i} onClick={() => onNavigate?.(c, i)}>
                    {c.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    data-i={i}
                    onClick={() => {
                      onNavigate?.(c, i)
                      emit(list.current, 'change')
                    }}
                  >
                    {c.label}
                  </button>
                )}
              </li>
              {i === 0 && hidden > 0 && (
                <li style={vars({ '--i': 1 })}>
                  <button
                    type="button"
                    className="mv-crumbs-more"
                    aria-label={`Show ${hidden} more`}
                    onClick={() => {
                      setExpanded(true)
                      requestAnimationFrame(() =>
                        list.current?.querySelector<HTMLElement>('[data-i="1"]')?.focus(),
                      )
                    }}
                  >
                    …
                  </button>
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export function pageList(page: number, count: number, siblings = 1) {
  const out: number[] = []
  for (let i = 1; i <= count; i++) {
    if (i === 1 || i === count || Math.abs(i - page) <= siblings) out.push(i)
    else if (out.at(-1) !== 0) out.push(0)
  }
  return out
}

export function Pagination({
  label = 'Pages',
  count = 12,
  page,
  defaultPage = 1,
  siblings = 1,
  onChange,
}: ControlProps & {
  label?: string
  count?: number
  page?: number
  defaultPage?: number
  siblings?: number
  onChange?: (page: number) => void
}) {
  const [p, setP] = useControllable(page, defaultPage, onChange)
  const ref = useRef<HTMLElement>(null)
  const go = (n: number) => {
    if (n < 1 || n > count || n === p) return
    setP(n)
    emit(ref.current, 'change')
  }
  return (
    <nav ref={ref} className="mv-c mv-pages" aria-label={label}>
      <button
        type="button"
        className="mv-pages-step"
        aria-label="Previous page"
        aria-disabled={p === 1 || undefined}
        onClick={() => go(p - 1)}
      >
        <ChevronLeft aria-hidden />
      </button>
      <ol>
        {pageList(p, count, siblings).map((n, i) => (
          <li key={n || `gap${i}`}>
            {n ? (
              <button
                type="button"
                aria-current={n === p ? 'page' : undefined}
                aria-label={`Page ${n}`}
                onClick={() => go(n)}
              >
                {n}
              </button>
            ) : (
              <span aria-hidden>…</span>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="mv-pages-step"
        aria-label="Next page"
        aria-disabled={p === count || undefined}
        onClick={() => go(p + 1)}
      >
        <ChevronRight aria-hidden />
      </button>
    </nav>
  )
}

export interface Command {
  id: string
  label: string
  group?: string
  icon?: LucideIcon
  shortcut?: string
  keywords?: string
  run?: () => void
}
const COMMANDS: readonly Command[] = [
  { id: 'new-issue', label: 'New issue', group: 'Create', icon: Plus, shortcut: 'N' },
  { id: 'add-hero', label: 'Recruit hero', group: 'Create', icon: UserPlus, keywords: 'team member' },
  { id: 'search', label: 'Search the multiverse', group: 'Go to', icon: Search, shortcut: '/' },
  { id: 'settings', label: 'Open settings', group: 'Go to', icon: Settings, shortcut: ',' },
  { id: 'night', label: 'Toggle night patrol', group: 'Preferences', icon: Moon, keywords: 'dark theme' },
]
const noop = () => () => {}

export function CommandPalette({
  label = 'Command palette',
  commands = COMMANDS,
  placeholder = 'Type a command…',
  hotkey = null,
  onRun,
}: ControlProps & {
  label?: string
  commands?: readonly Command[]
  placeholder?: string
  hotkey?: string | null
  onRun?: (cmd: Command) => void
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [ran, setRan] = useState<string | null>(null)
  const dlg = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    base = useId()
  const mac = useSyncExternalStore(
    noop,
    () => /Mac|iP(hone|ad)/.test(navigator.platform),
    () => false,
  )
  useDialog(dlg, open)
  const show = () => {
    setQ('')
    setActive(0)
    setOpen(true)
  }
  useEffect(() => {
    if (!hotkey) return
    const f = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === hotkey) {
        e.preventDefault()
        if (dlg.current?.open) setOpen(false)
        else show()
      }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [hotkey])
  const needle = q.trim().toLowerCase()
  const found = commands.filter((c) =>
    `${c.label} ${c.group ?? ''} ${c.keywords ?? ''}`.toLowerCase().includes(needle),
  )
  const groups = [...new Set(found.map((c) => c.group ?? ''))]
  const run = (c: Command | undefined) => {
    if (!c) return
    setOpen(false)
    setRan(c.label)
    c.run?.()
    onRun?.(c)
    emit(trigger.current, 'change')
  }
  return (
    <div className="mv-c mv-cmd">
      <button ref={trigger} type="button" className="mv-cmd-trigger" aria-haspopup="dialog" onClick={show}>
        <Search aria-hidden />
        <span>Search commands</span>
        {hotkey && (
          <kbd>
            {mac ? '⌘' : 'Ctrl'} {hotkey.toUpperCase()}
          </kbd>
        )}
      </button>
      <p className="mv-cmd-ran" role="status">
        {ran ? (
          <>
            Ran <b>{ran}</b>
          </>
        ) : (
          'Nothing run yet'
        )}
      </p>
      <dialog
        ref={dlg}
        className="mv-dialog mv-cmd-dlg"
        aria-label={label}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false)
        }}
      >
        <div className="mv-cmd-box">
          <div className="mv-cmd-field">
            <Search aria-hidden />
            <input
              role="combobox"
              aria-label={label}
              placeholder={placeholder}
              value={q}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              aria-expanded
              aria-controls={`${base}l`}
              aria-activedescendant={found[active] ? `${base}-${found[active].id}` : undefined}
              onChange={(e) => {
                setQ(e.target.value)
                setActive(0)
              }}
              onKeyDown={(e) => {
                const n = found.length
                  ? roving(e.key, active, found.length, 'ArrowUp', 'ArrowDown', false)
                  : null
                if (n !== null) {
                  e.preventDefault()
                  setActive(n)
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  run(found[active])
                }
              }}
            />
            <kbd>Esc</kbd>
          </div>
          <div id={`${base}l`} role="listbox" aria-label="Command results" className="mv-cmd-list">
            {found.length ? (
              groups.map((g) => (
                <div key={g} role="group" aria-labelledby={`${base}g${g}`}>
                  <div id={`${base}g${g}`} role="presentation" className="mv-cmd-group">
                    {g}
                  </div>
                  {found
                    .filter((c) => (c.group ?? '') === g)
                    .map((c) => {
                      const k = found.indexOf(c)
                      return (
                        <div
                          key={c.id}
                          id={`${base}-${c.id}`}
                          role="option"
                          aria-selected={k === active}
                          onPointerEnter={() => setActive(k)}
                          onClick={() => run(c)}
                        >
                          {c.icon && <c.icon aria-hidden />}
                          <span>{c.label}</span>
                          {c.shortcut && <kbd>{c.shortcut}</kbd>}
                        </div>
                      )
                    })}
                </div>
              ))
            ) : (
              <p className="mv-cmd-empty">No commands match “{q}”</p>
            )}
          </div>
          <div className="mv-cmd-foot" aria-hidden>
            <span>↑↓ move</span>
            <span>
              <CornerDownLeft /> run
            </span>
            <span>esc close</span>
          </div>
        </div>
      </dialog>
    </div>
  )
}

const MENU: readonly NavItem[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'issues', label: 'Issues', icon: BookOpen },
  { id: 'heroes', label: 'Heroes', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function HamburgerMenu({
  label = 'Menu',
  items = MENU,
  onSelect,
}: ControlProps & { label?: string; items?: readonly NavItem[]; onSelect?: (item: NavItem) => void }) {
  const pop = useRef<HTMLElement>(null),
    btn = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const [picked, setPicked] = useState<string | null>(null)
  const open = usePopoverOpen(pop, () => emit(btn.current, 'change'))
  return (
    <div className="mv-c mv-burger" data-open={open || undefined}>
      <button
        ref={btn}
        type="button"
        className="mv-burger-btn mv-anchor"
        popoverTarget={id}
        aria-expanded={open}
        aria-controls={id}
      >
        <span className="mv-burger-lines" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span>{open ? 'Close' : label}</span>
      </button>
      <nav ref={pop} id={id} popover="auto" aria-label={label} className="mv-float mv-burger-panel">
        <ul>
          {items.map((it, i) => (
            <li key={it.id} style={vars({ '--i': i })}>
              <NavEntry
                item={it}
                current={it.id === picked}
                onPick={() => {
                  setPicked(it.id)
                  onSelect?.(it)
                  pop.current?.hidePopover()
                  btn.current?.focus()
                }}
              />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

const STORY = [
  'Chapter 1: The spark',
  'Chapter 2: A suspicious meteor',
  'Chapter 3: Training montage',
  'Chapter 4: The rival appears',
  'Chapter 5: Rooftop showdown',
  'Chapter 6: Cliffhanger!',
]

export function BackToTop({
  label = 'Back to top',
  threshold = 120,
  children,
  onTop,
}: ControlProps & { label?: string; threshold?: number; children?: ReactNode; onTop?: () => void }) {
  const scroller = useRef<HTMLDivElement>(null),
    btn = useRef<HTMLButtonElement>(null)
  const [y, setY] = useState({ top: 0, p: 0 })
  const reduced = useReducedMotion()
  const shown = y.top > threshold
  return (
    <div className="mv-c mv-top" data-shown={shown || undefined} style={vars({ '--p': y.p })}>
      <div
        ref={scroller}
        className="mv-top-scroll"
        tabIndex={0}
        role="region"
        aria-label="Story"
        onScroll={(e) => {
          const el = e.currentTarget
          setY({ top: el.scrollTop, p: el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight) })
        }}
      >
        {children ??
          STORY.map((s, i) => (
            <p key={s} className="mv-top-panel" style={vars({ '--i': i })}>
              <b>{s}</b>
              <span>Scroll down. The button appears after {threshold}px.</span>
            </p>
          ))}
      </div>
      <button
        ref={btn}
        type="button"
        className="mv-top-btn"
        aria-label={label}
        inert={!shown}
        onClick={() => {
          scroller.current?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
          scroller.current?.focus({ preventScroll: true })
          onTop?.()
          emit(btn.current, 'change')
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden>
          <circle cx="24" cy="24" r="21" />
          <circle cx="24" cy="24" r="21" pathLength={1} />
        </svg>
        <ArrowUp aria-hidden />
      </button>
    </div>
  )
}
