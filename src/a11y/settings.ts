// Display preferences from the accessibility menu. Pure logic so it can be unit-tested without a DOM.
// They live only in this browser (localStorage) and are never sent anywhere.

export const TEXT_STEPS = [100, 112.5, 125, 150] as const // root font-size in %, every size in the app is in rem

export type A11ySettings = {
  textStep: number // index into TEXT_STEPS
  highContrast: boolean
  underlineLinks: boolean
  readableFont: boolean
  stopMotion: boolean
}

export const DEFAULTS: A11ySettings = {
  textStep: 0,
  highContrast: false,
  underlineLinks: false,
  readableFont: false,
  stopMotion: false,
}

export const STORAGE_KEY = 'yomi.a11y'

const clampStep = (n: number) => Math.min(TEXT_STEPS.length - 1, Math.max(0, Math.round(n)))

/** Reads whatever was stored, keeping only known keys with the right types. Bad or missing data gives the defaults. */
export function parseSettings(raw: string | null): A11ySettings {
  if (!raw) return { ...DEFAULTS }
  let data: unknown
  try { data = JSON.parse(raw) } catch { return { ...DEFAULTS } }
  if (typeof data !== 'object' || data === null) return { ...DEFAULTS }
  const d = data as Record<string, unknown>
  const bool = (k: keyof A11ySettings) => (typeof d[k] === 'boolean' ? (d[k] as boolean) : (DEFAULTS[k] as boolean))
  return {
    textStep: typeof d.textStep === 'number' && Number.isFinite(d.textStep) ? clampStep(d.textStep) : DEFAULTS.textStep,
    highContrast: bool('highContrast'),
    underlineLinks: bool('underlineLinks'),
    readableFont: bool('readableFont'),
    stopMotion: bool('stopMotion'),
  }
}

export const stepText = (s: A11ySettings, delta: number): A11ySettings => ({ ...s, textStep: clampStep(s.textStep + delta) })

export const isDefault = (s: A11ySettings) =>
  (Object.keys(DEFAULTS) as (keyof A11ySettings)[]).every(k => s[k] === DEFAULTS[k])

/** Classes for <html>. The CSS for each one is in index.css. */
export function rootClasses(s: A11ySettings): string[] {
  return [
    s.highContrast && 'a11y-contrast',
    s.underlineLinks && 'a11y-links',
    s.readableFont && 'a11y-font',
    s.stopMotion && 'a11y-no-motion',
  ].filter((c): c is string => Boolean(c))
}

export const ALL_ROOT_CLASSES = ['a11y-contrast', 'a11y-links', 'a11y-font', 'a11y-no-motion']
