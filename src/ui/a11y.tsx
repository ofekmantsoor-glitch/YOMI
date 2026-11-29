// Accessibility layer (IS 5568 = WCAG 2.0 AA). Everything here is built in, no third-party toolbar or script:
// the gov.il guidance says a toolbar is optional and never replaces meeting the standard, and the product forbids
// third-party code. The menu only helps people who don't use their own browser/OS settings.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Accessibility, X } from 'lucide-react'
import { copy } from '../copy'

// ── Page title (WCAG 2.4.2) ──
export function usePageTitle(title: string | undefined) {
  useEffect(() => { document.title = title ? `${title} · ${copy.appName}` : copy.appName }, [title])
}

// ── Skip link (2.4.1) and focus on navigation (2.4.3) ──
export const CONTENT_ID = 'content'

export function SkipLink() {
  return (
    <a href={`#${CONTENT_ID}`}
      onClick={e => { e.preventDefault(); focusContent() }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-full focus:bg-primary focus:text-white focus:px-5 focus:py-3 focus:font-medium">
      {copy.skipToContent}
    </a>
  )
}

/** Moves focus to the screen's heading so a screen reader announces the new screen, like a page load. */
function focusContent() {
  const box = document.getElementById(CONTENT_ID)
  if (!box) return
  const target = box.querySelector<HTMLElement>('h1') ?? box
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: false })
}

/** Wraps the routed screen. Focus moves to it on every client-side navigation, but not on the first load. */
export function Content({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const prev = useRef(pathname) // compare paths, not a "first run" flag: StrictMode runs effects twice in dev
  useEffect(() => {
    if (prev.current === pathname) return
    prev.current = pathname
    const box = document.getElementById(CONTENT_ID)
    if (!box) return
    // Screens that load data show "טוען…" first, so wait (briefly) for the new screen's h1 to appear.
    // Stop if the person has already moved focus somewhere else themselves.
    const untouched = () => [document.body, box, null].includes(document.activeElement as HTMLElement | null)
      || !box.contains(document.activeElement)
    const tryFocus = () => {
      if (!box.querySelector('h1')) return false
      if (untouched()) focusContent()
      return true
    }
    const raf = requestAnimationFrame(() => {
      if (tryFocus()) return
      box.focus() // until the heading arrives
      const obs = new MutationObserver(() => { if (tryFocus()) obs.disconnect() })
      obs.observe(box, { childList: true, subtree: true })
      cleanup.obs = obs
      cleanup.timer = window.setTimeout(() => obs.disconnect(), 3000)
    })
    const cleanup: { obs?: MutationObserver; timer?: number } = {}
    return () => { cancelAnimationFrame(raf); cleanup.obs?.disconnect(); clearTimeout(cleanup.timer) }
  }, [pathname])
  return <div id={CONTENT_ID} tabIndex={-1} className="outline-none">{children}</div>
}

// ── Display preferences ──
// Stored in localStorage. These are display settings only, never clinical content (PRD: no clinical data in browser storage).
/** Text size scale: step 0 = רגיל (100%) … step 4 = גדול (150%), 12.5% per step. Layout is rem-based, so it all scales. */
export const TEXT_STEPS = 4
export const textPercent = (step: number) => 100 + step * 12.5
export interface A11yPrefs { text: number; contrast: boolean; links: boolean; motion: boolean }
const DEFAULTS: A11yPrefs = { text: 0, contrast: false, links: false, motion: false }
const KEY = 'yomi-a11y'

export function loadPrefs(): A11yPrefs {
  try {
    const p = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    const t = Number(p.text) // older saved values were 'normal' | 'large' | 'xlarge'
    p.text = Number.isFinite(t) ? Math.min(TEXT_STEPS, Math.max(0, Math.round(t))) : ({ large: 2, xlarge: 4 } as Record<string, number>)[p.text] ?? 0
    return p
  } catch { return DEFAULTS }
}
export function applyPrefs(p: A11yPrefs) {
  const html = document.documentElement
  html.style.fontSize = p.text ? `${textPercent(p.text)}%` : ''
  html.dataset.text = String(p.text)
  html.classList.toggle('a11y-contrast', p.contrast)
  html.classList.toggle('a11y-links', p.links)
  html.classList.toggle('a11y-motion', p.motion)
}
function savePrefs(p: A11yPrefs) {
  applyPrefs(p)
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private mode: settings last until reload */ }
}

/** "נגישות" button in the header. A native modal <dialog>: focus is trapped, Esc closes, focus returns to the button. */
export function AccessibilityMenu({ statementPath }: { statementPath: string }) {
  const [prefs, setPrefs] = useState(loadPrefs)
  const ref = useRef<HTMLDialogElement>(null)
  const set = (p: Partial<A11yPrefs>) => setPrefs(cur => { const next = { ...cur, ...p }; savePrefs(next); return next })
  const toggles: [keyof Omit<A11yPrefs, 'text'>, string][] = [
    ['contrast', 'ניגודיות גבוהה'], ['links', 'הדגשת קישורים'], ['motion', 'עצירת אנימציות'],
  ]
  return (
    <>
      {/* Icon only, round. The name stays for screen readers (sr-only) and as a tooltip on hover. */}
      <button type="button" onClick={() => ref.current?.showModal()} aria-haspopup="dialog" title={copy.a11yMenu}
        className="glass inline-grid place-items-center size-11 shrink-0 rounded-full text-primary hover:bg-white">
        <Accessibility aria-hidden size={22} /><span className="sr-only">{copy.a11yMenu}</span>
      </button>
      <dialog ref={ref} aria-labelledby="a11y-title"
        onClick={e => { if (e.target === ref.current) ref.current.close() }}
        className="glass-strong m-auto w-[min(26rem,calc(100%-2rem))] rounded-lg p-0 text-ink backdrop:bg-ink/40">
        <div className="p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="a11y-title" className="text-xl font-semibold">{copy.a11yMenuTitle}</h2>
            <button type="button" onClick={() => ref.current?.close()}
              className="inline-grid place-items-center size-11 rounded-full text-primary hover:bg-white">
              <X aria-hidden size={22} /><span className="sr-only">סגירה</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="a11y-text" className="font-medium">גודל טקסט</label>
              <output htmlFor="a11y-text" className="min-w-14 text-center rounded-full px-3 py-0.5 font-semibold tabular-nums bg-primary-fixed text-on-primary-fixed">
                {textPercent(prefs.text)}%
              </output>
            </div>
            <input id="a11y-text" type="range" min={0} max={TEXT_STEPS} step={1} value={prefs.text}
              aria-valuetext={`${textPercent(prefs.text)}%`}
              onChange={e => set({ text: Number(e.target.value) })}
              style={{ '--fill': `${(prefs.text / TEXT_STEPS) * 100}%` } as React.CSSProperties}
              className="yomi-range" />
            <div className="flex justify-between text-muted" aria-hidden>
              <span className="text-sm">רגיל</span><span className="text-lg font-medium">גדול</span>
            </div>
          </div>

          <div className="space-y-1">
            {toggles.map(([k, label]) => (
              <label key={k} className="flex items-center justify-between gap-3 min-h-12 rounded-md px-3 cursor-pointer hover:bg-white/70">
                <span>{label}</span>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden className="text-sm text-muted w-10 text-start">{prefs[k] ? 'פועל' : 'כבוי'}</span>
                  <input type="checkbox" role="switch" checked={prefs[k]} onChange={e => set({ [k]: e.target.checked })}
                    className="yomi-switch" />
                </span>
              </label>
            ))}
          </div>

          <p className="text-sm text-muted">{copy.a11yBrowserHint}</p>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => set(DEFAULTS)} className="rounded-full min-h-11 px-4 font-medium text-primary border-2 border-outline-variant">
              איפוס הגדרות
            </button>
            <Link to={statementPath} onClick={() => ref.current?.close()} className="min-h-11 inline-flex items-center text-primary underline">
              {copy.a11yStatementTitle}
            </Link>
          </div>
        </div>
      </dialog>
    </>
  )
}

/** Footer on every screen: the accessibility statement must be reachable from every page. */
export function A11yFooterLink({ to }: { to: string }) {
  return (
    <Link to={to} className="underline text-primary min-h-11 inline-flex items-center">{copy.a11yStatementTitle}</Link>
  )
}
