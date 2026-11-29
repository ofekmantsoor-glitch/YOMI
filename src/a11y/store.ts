// Holds the accessibility settings, applies them to <html> and keeps them in this browser only.
import { useSyncExternalStore } from 'react'
import { ALL_ROOT_CLASSES, DEFAULTS, STORAGE_KEY, TEXT_STEPS, parseSettings, rootClasses, type A11ySettings } from './settings'

function read(): A11ySettings {
  try { return parseSettings(localStorage.getItem(STORAGE_KEY)) } catch { return { ...DEFAULTS } }
}

let current: A11ySettings = read()
const listeners = new Set<() => void>()

function apply(s: A11ySettings) {
  const root = document.documentElement
  root.classList.remove(...ALL_ROOT_CLASSES)
  root.classList.add(...rootClasses(s))
  root.style.fontSize = s.textStep === 0 ? '' : `${TEXT_STEPS[s.textStep]}%`
}

/** Call once before the first render so the page never flashes in the old settings. */
export function initA11y() { apply(current) }

export function setA11y(next: A11ySettings) {
  current = next
  apply(next)
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* private mode: works for this visit only */ }
  listeners.forEach(l => l())
}

export function useA11y(): A11ySettings {
  return useSyncExternalStore(
    l => { listeners.add(l); return () => listeners.delete(l) },
    () => current,
  )
}
