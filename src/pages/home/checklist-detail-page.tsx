import { useTranslation } from 'react-i18next'
import { useLocation, useParams } from 'react-router-dom'
import { useMe } from '@/features/auth/use-session'
import {
  detailBackPath,
  detailBackState,
  nextMark,
} from '@/features/checklist/checklist'
import { ChecklistDetail } from '@/features/checklist/ui/checklist-detail'
import {
  useChecklistItem,
  useMarkChecklistItem,
} from '@/features/checklist/use-checklist'
import { currentLanguage } from '@/shared/i18n'
import { useDocumentTitle } from '@/shared/lib/document-title'
import { PageBody, PageLoader } from '@/shared/ui/mobile-frame'
import { Muted } from '@/shared/ui/page'
import { QueryState } from '@/shared/ui/query-state'
import { ScreenHeader } from '@/shared/ui/screen-header'

export function ChecklistDetailPage() {
  const { t } = useTranslation()
  const { code } = useParams<{ code: string }>()
  const { state } = useLocation()
  const back = detailBackPath(state)
  const { data: me } = useMe()
  const language = currentLanguage()
  const memberId = me?.id ?? 0

  const query = useChecklistItem(memberId, language, code)
  const mark = useMarkChecklistItem(memberId, language)
  const item = query.item
  useDocumentTitle(item?.title, t('checklist.detail.screenTitle'))

  if (!item) {
    return (
      <>
        <ScreenHeader
          back={{
            label: t('common.back'),
            to: back,
            state: detailBackState(state),
          }}
          title={t('checklist.detail.screenTitle')}
        />
        <PageBody>
          {/* #152: a failed load offers a retry; "not found" is only a list without the item. */}
          <QueryState query={query}>
            {query.notFound ? (
              <Muted>{t('checklist.detail.notFound')}</Muted>
            ) : (
              <PageLoader label={t('common.loading')} />
            )}
          </QueryState>
        </PageBody>
      </>
    )
  }

  return (
    <ChecklistDetail
      item={item}
      memberId={memberId}
      busy={mark.isPending}
      onToggleDone={() =>
        mark.mutate({ item, mark: nextMark(item, 'toggleDone') })
      }
      onToggleNotApplicable={() =>
        mark.mutate({ item, mark: nextMark(item, 'toggleNotApplicable') })
      }
    />
  )
}
