// Accessibility menu ("סרגל נגישות"). Built in-house: no third-party script (CLAUDE.md: no third-party tools).
// It adds display options on top of the site itself, which is built to SI 5568 / WCAG 2.1 AA. It does not replace that.
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Accessibility, Check, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { cx } from '../ui/kit'
import { DEFAULTS, TEXT_STEPS, isDefault, stepText, type A11ySettings } from './settings'
import { setA11y, useA11y } from './store'

const toggles: { key: Exclude<keyof A11ySettings, 'textStep'>; label: string }[] = [
  { key: 'highContrast', label: 'ניגודיות גבוהה' },
  { key: 'underlineLinks', label: 'הדגשת קישורים' },
  { key: 'readableFont', label: 'גופן קריא' },
  { key: 'stopMotion', label: 'עצירת אנימציות' },
]

const row = 'flex w-full items-center justify-between gap-3 rounded-md min-h-12 px-4 border-2 font-medium'

export function AccessibilityMenu({ statementPath }: { statementPath: string }) {
  const s = useA11y()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const titleId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const close = (returnFocus = true) => {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [open])

  const percent = TEXT_STEPS[s.textStep]

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="תפריט נגישות"
        className="glass inline-flex items-center justify-center gap-1.5 rounded-full min-h-11 min-w-11 px-3 text-sm font-medium text-primary"
      >
        <Accessibility aria-hidden size={20} />
        <span aria-hidden className="hidden sm:inline">נגישות</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          className="glass-strong absolute top-full end-0 z-50 mt-2 w-[min(22rem,calc(100vw-2.5rem))] rounded-lg p-4 text-ink"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id={titleId} className="text-lg font-semibold">תפריט נגישות</h2>
            <button type="button" onClick={() => close()} className="inline-flex items-center justify-center rounded-full size-11 text-primary">
              <X aria-hidden size={20} />
              <span className="sr-only">סגירת תפריט הנגישות</span>
            </button>
          </div>

          <div role="group" aria-labelledby={`${titleId}-text`} className="mb-3">
            <p id={`${titleId}-text`} className="mb-1.5 font-medium">גודל טקסט</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setA11y(stepText(s, -1))} disabled={s.textStep === 0}
                className="glass inline-flex items-center justify-center rounded-full size-12 text-primary disabled:opacity-50">
                <Minus aria-hidden size={20} /><span className="sr-only">הקטנת טקסט</span>
              </button>
              <output aria-live="polite" className="min-w-16 text-center font-medium tabular-nums">{percent}%</output>
              <button type="button" onClick={() => setA11y(stepText(s, 1))} disabled={s.textStep === TEXT_STEPS.length - 1}
                className="glass inline-flex items-center justify-center rounded-full size-12 text-primary disabled:opacity-50">
                <Plus aria-hidden size={20} /><span className="sr-only">הגדלת טקסט</span>
              </button>
            </div>
          </div>

          <ul className="space-y-2">
            {toggles.map(({ key, label }) => {
              const on = s[key]
              return (
                <li key={key}>
                  <button type="button" aria-pressed={on} onClick={() => setA11y({ ...s, [key]: !on })}
                    className={cx(row, on ? 'border-primary bg-primary-fixed text-on-primary-fixed' : 'border-outline-variant bg-white/70')}>
                    <span>{label}</span>
                    {/* State is shown by a mark and a word, never by color alone. */}
                    <span aria-hidden className="inline-flex items-center gap-1 text-sm">
                      {on ? <><Check size={18} />פעיל</> : <span className="text-muted">כבוי</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <button type="button" onClick={() => setA11y({ ...DEFAULTS })} disabled={isDefault(s)}
            className="mt-3 inline-flex items-center gap-2 rounded-full min-h-11 px-3 font-medium text-primary disabled:opacity-50">
            <RotateCcw aria-hidden size={18} />איפוס הגדרות הנגישות
          </button>

          <p className="mt-2 text-sm text-muted">ההגדרות נשמרות רק בדפדפן הזה. אפשר גם להגדיל את התצוגה בדפדפן עצמו.</p>
          <Link to={statementPath} onClick={() => close(false)} className="mt-2 inline-flex items-center min-h-11 font-medium text-primary underline">
            הצהרת הנגישות
          </Link>
        </div>
      )}
    </div>
  )
}

/** First focusable element on every page: jumps over the header to the main content (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={e => {
        e.preventDefault()
        const main = document.querySelector('main')
        if (!main) return
        main.setAttribute('tabindex', '-1')
        main.focus()
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-medium focus:text-primary"
    >
      דילוג לתוכן הראשי
    </a>
  )
}
