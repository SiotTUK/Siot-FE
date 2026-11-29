import type { QueryClient } from '@tanstack/react-query'
import { forgetBillCards } from '@/features/chat/chat-bill-cards'
import { forgetConversation } from '@/features/chat/chat-entry'
import type { MemberResponse } from '@/shared/api/types'
import { meQueryKey } from './api'
import { rotateSessionScope } from './session-scope'

/**
 * Forgets what one member left on this device, except `me` itself. Some keys
 * (chat) carry no member id, so every query goes, not a list of features (#151).
 */
export function forgetMemberData(queryClient: QueryClient) {
  rotateSessionScope(queryClient)
  forgetConversation()
  forgetBillCards()
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== meQueryKey[0],
  })
}

/**
 * However the session ends (logout, an expired request, a password reset, or
 * a `me` refresh that answers 401 → null), `me` turns from a member into null.
 * The member's data is forgotten right then (#151).
 */
export function forgetMemberDataOnSignOut(queryClient: QueryClient) {
  let memberId = queryClient.getQueryData<MemberResponse | null>(meQueryKey)?.id
  return queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.query.queryKey[0] !== meQueryKey[0])
      return
    const member = event.query.state.data as MemberResponse | null | undefined
    if (member) memberId = member.id
    else if (member === null && memberId !== undefined) {
      memberId = undefined
      forgetMemberData(queryClient)
    }
  })
}
