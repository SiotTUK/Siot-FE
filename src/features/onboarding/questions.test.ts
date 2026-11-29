import { describe, expect, it } from 'vitest'
import { isQuestion, questionOrder } from './questions'

describe('isQuestion', () => {
  it('accepts every onboarding question name', () => {
    for (const question of questionOrder)
      expect(isQuestion(question)).toBe(true)
  })

  it('rejects inherited object names, screen paths and missing values (#154)', () => {
    for (const value of [
      'toString',
      'valueOf',
      'hasOwnProperty',
      'constructor',
      '__proto__',
      'type',
      'entry-date',
      undefined,
    ])
      expect(isQuestion(value)).toBe(false)
  })
})
