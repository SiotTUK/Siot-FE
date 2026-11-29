import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  announcementText,
  createRouteAnnouncer,
  formatDocumentTitle,
  routeTitleKey,
} from './document-title'

describe('createRouteAnnouncer', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function setup() {
    vi.useFakeTimers()
    const page = { title: '생활 안내 · 웰컴시흥', brand: '웰컴시흥' }
    const said: string[] = []
    const announcer = createRouteAnnouncer({
      announce: (text) => said.push(text),
      readTitle: () => page.title,
      readBrand: () => page.brand,
    })
    return { page, said, announcer }
  }

  it('stays silent on the first route and the same path', () => {
    const { said, announcer } = setup()
    announcer.route('/rules')
    announcer.route('/rules')
    vi.runAllTimers()
    expect(said).toEqual([])
  })

  it('reads the title a detail screen set after the route change', () => {
    const { page, said, announcer } = setup()
    announcer.route('/rules')
    announcer.route('/rules/category/order')
    page.title = '기초 질서 · 생활 안내 · 웰컴시흥'
    vi.advanceTimersByTime(299)
    expect(said).toEqual([''])
    vi.advanceTimersByTime(1)
    expect(said).toEqual(['', '기초 질서 · 생활 안내'])
  })

  it('clears first so the same words are read again', () => {
    const { said, announcer } = setup()
    announcer.route('/events')
    announcer.route('/events/1')
    vi.runAllTimers()
    announcer.route('/events/2')
    vi.runAllTimers()
    expect(said).toEqual(['', '생활 안내', '', '생활 안내'])
  })

  it('reads only the last of quick route changes', () => {
    const { page, said, announcer } = setup()
    announcer.route('/login')
    announcer.route('/home')
    announcer.route('/onboarding/type')
    page.title = '나의 상황 · 웰컴시흥'
    vi.runAllTimers()
    expect(said).toEqual(['', '', '나의 상황'])
  })

  it('reads in the language chosen while waiting', () => {
    const { page, said, announcer } = setup()
    announcer.route('/home')
    announcer.route('/calendar')
    page.title = 'Calendar · Welcome Siheung'
    page.brand = 'Welcome Siheung'
    vi.runAllTimers()
    expect(said).toEqual(['', 'Calendar'])
  })

  it('stops a pending announcement', () => {
    const { said, announcer } = setup()
    announcer.route('/home')
    announcer.route('/calendar')
    announcer.stop()
    vi.runAllTimers()
    expect(said).toEqual([''])
  })
})

describe('formatDocumentTitle', () => {
  it('joins screen name and brand across languages', () => {
    expect(formatDocumentTitle('웰컴시흥', '홈')).toBe('홈 · 웰컴시흥')
    expect(formatDocumentTitle('Welcome Siheung', 'Home')).toBe(
      'Home · Welcome Siheung',
    )
    expect(formatDocumentTitle('欢迎来到始兴', '首页')).toBe(
      '首页 · 欢迎来到始兴',
    )
    expect(formatDocumentTitle('Chào mừng đến Siheung', 'Trang chủ')).toBe(
      'Trang chủ · Chào mừng đến Siheung',
    )
  })

  it('includes item title on detail screens and falls back cleanly while loading or on error', () => {
    expect(
      formatDocumentTitle('웰컴시흥', '한국어 무료 강좌', '행사 상세'),
    ).toBe('한국어 무료 강좌 · 행사 상세 · 웰컴시흥')
    expect(formatDocumentTitle('웰컴시흥', undefined, '행사 상세')).toBe(
      '행사 상세 · 웰컴시흥',
    )
    expect(formatDocumentTitle('웰컴시흥', null, '할 일 상세')).toBe(
      '할 일 상세 · 웰컴시흥',
    )
    expect(formatDocumentTitle('웰컴시흥', '   ', '')).toBe('웰컴시흥')
  })

  it('deduplicates identical segments and brand name', () => {
    expect(formatDocumentTitle('웰컴시흥', '웰컴시흥')).toBe('웰컴시흥')
    expect(formatDocumentTitle('웰컴시흥', '생활 안내', '생활 안내')).toBe(
      '생활 안내 · 웰컴시흥',
    )
  })
})

describe('announcementText', () => {
  it('reads the item and screen without the brand', () => {
    expect(
      announcementText('외국인등록 · 할 일 상세 · 웰컴시흥', '웰컴시흥'),
    ).toBe('외국인등록 · 할 일 상세')
    expect(announcementText('Home · Welcome Siheung', 'Welcome Siheung')).toBe(
      'Home',
    )
    expect(announcementText('웰컴시흥', '웰컴시흥')).toBe('웰컴시흥')
  })
})

describe('routeTitleKey', () => {
  it('picks the deepest matched route handle with titleKey', () => {
    expect(
      routeTitleKey([
        { handle: undefined },
        { handle: { titleKey: 'admin.title' } },
        { handle: { titleKey: 'admin.menuReports' } },
      ]),
    ).toBe('admin.menuReports')
    expect(routeTitleKey([{ handle: null }, { handle: {} }])).toBeUndefined()
  })
})
