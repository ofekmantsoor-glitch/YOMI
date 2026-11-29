import { describe, expect, it } from 'vitest'
import { DEFAULTS, TEXT_STEPS, isDefault, parseSettings, rootClasses, stepText } from './settings'

describe('parseSettings', () => {
  it('gives the defaults when nothing is stored', () => {
    expect(parseSettings(null)).toEqual(DEFAULTS)
  })
  it('gives the defaults for broken JSON or a non-object', () => {
    expect(parseSettings('{oops')).toEqual(DEFAULTS)
    expect(parseSettings('42')).toEqual(DEFAULTS)
    expect(parseSettings('null')).toEqual(DEFAULTS)
  })
  it('keeps known values and ignores wrong types and unknown keys', () => {
    const s = parseSettings(JSON.stringify({ highContrast: true, underlineLinks: 'yes', textStep: 2, evil: '<script>' }))
    expect(s).toEqual({ ...DEFAULTS, highContrast: true, textStep: 2 })
    expect(s).not.toHaveProperty('evil')
  })
  it('clamps the text step into range', () => {
    expect(parseSettings(JSON.stringify({ textStep: 99 })).textStep).toBe(TEXT_STEPS.length - 1)
    expect(parseSettings(JSON.stringify({ textStep: -3 })).textStep).toBe(0)
  })
})

describe('stepText', () => {
  it('moves one step and stops at both ends', () => {
    expect(stepText(DEFAULTS, 1).textStep).toBe(1)
    expect(stepText(DEFAULTS, -1).textStep).toBe(0)
    expect(stepText({ ...DEFAULTS, textStep: TEXT_STEPS.length - 1 }, 1).textStep).toBe(TEXT_STEPS.length - 1)
  })
})

describe('rootClasses / isDefault', () => {
  it('has no classes and counts as default for the defaults', () => {
    expect(rootClasses(DEFAULTS)).toEqual([])
    expect(isDefault(DEFAULTS)).toBe(true)
  })
  it('adds one class per option that is on', () => {
    const s = { ...DEFAULTS, highContrast: true, stopMotion: true }
    expect(rootClasses(s)).toEqual(['a11y-contrast', 'a11y-no-motion'])
    expect(isDefault(s)).toBe(false)
  })
})
