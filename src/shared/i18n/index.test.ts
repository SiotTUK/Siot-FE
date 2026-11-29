import { afterEach, describe, expect, it } from 'vitest'
import i18n, { currentLanguage, isLanguage } from './index'

describe('isLanguage', () => {
  it('accepts the four supported languages', () => {
    for (const language of ['ko', 'en', 'zh', 'vi'])
      expect(isLanguage(language)).toBe(true)
  })

  it('rejects inherited object names and other values (#154)', () => {
    for (const value of ['toString', 'constructor', '__proto__', 'fr', '', 1])
      expect(isLanguage(value)).toBe(false)
  })
})

describe('currentLanguage', () => {
  afterEach(async () => {
    await i18n.changeLanguage('ko')
  })

  it('uses the chosen language before i18next resolves it after startup', async () => {
    await i18n.changeLanguage('en')
    // Right after `init`, i18next leaves resolvedLanguage empty until the
    // language is changed once (message bundles are added later).
    const resolved = i18n.resolvedLanguage
    Object.assign(i18n, { resolvedLanguage: undefined })
    try {
      expect(i18n.language).toBe('en')
      expect(currentLanguage()).toBe('en')
    } finally {
      Object.assign(i18n, { resolvedLanguage: resolved })
    }
  })

  it('follows the language t() renders with even if resolvedLanguage lags', async () => {
    await i18n.changeLanguage('vi')
    const resolved = i18n.resolvedLanguage
    Object.assign(i18n, { resolvedLanguage: 'ko' })
    try {
      expect(currentLanguage()).toBe('vi')
    } finally {
      Object.assign(i18n, { resolvedLanguage: resolved })
    }
  })

  it('falls back to Korean for an unsupported language', async () => {
    await i18n.changeLanguage('fr')
    Object.assign(i18n, { resolvedLanguage: undefined })
    expect(currentLanguage()).toBe('ko')
  })
})
