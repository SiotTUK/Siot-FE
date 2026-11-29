import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { chatKeys } from '@/features/chat/api'
import type { MemberResponse } from '@/shared/api/types'
import { meQueryKey } from './api'
import { forgetMemberData, forgetMemberDataOnSignOut } from './member-data'
import { captureSessionScope } from './session-scope'

const member = { id: 7, email: 'a@example.com' } as MemberResponse

function seeded() {
  const client = new QueryClient()
  client.setQueryData(meQueryKey, member)
  client.setQueryData(chatKeys.conversations(), { pages: [] })
  client.setQueryData(chatKeys.suggestions('ko'), { questions: ['?'] })
  client.setQueryData(['checklist', 7, 'ko'], { items: [] })
  return client
}

describe('forgetMemberData (#151)', () => {
  it('removes every query but me, chat included, and ends the session scope', () => {
    const client = seeded()
    const isCurrent = captureSessionScope(client, 7)
    forgetMemberData(client)
    expect(
      client
        .getQueryCache()
        .getAll()
        .map((q) => q.queryKey),
    ).toEqual([meQueryKey])
    expect(isCurrent()).toBe(false)
  })
})

describe('forgetMemberDataOnSignOut (#151)', () => {
  it('forgets the member when me turns into null, e.g. a 401 refresh', () => {
    const client = seeded()
    forgetMemberDataOnSignOut(client)
    client.setQueryData(meQueryKey, null)
    expect(client.getQueryData(chatKeys.conversations())).toBeUndefined()
    expect(client.getQueryData(chatKeys.suggestions('ko'))).toBeUndefined()
  })

  it('keeps data while the member stays signed in or was never signed in', () => {
    const client = seeded()
    forgetMemberDataOnSignOut(client)
    client.setQueryData(meQueryKey, { ...member, language: 'en' })
    expect(client.getQueryData(chatKeys.conversations())).toBeDefined()

    const guest = new QueryClient()
    guest.setQueryData(['rules', 'list', 'ko'], [])
    forgetMemberDataOnSignOut(guest)
    guest.setQueryData(meQueryKey, null)
    expect(guest.getQueryData(['rules', 'list', 'ko'])).toEqual([])
  })
})
