import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export interface RouteTitleHandle {
  titleKey: string
}

/**
 * Formats the browser document title (WCAG 2.4.2, #125):
 * "Screen · Brand" or "Item · Screen · Brand", omitting empty/duplicate parts.
 */
export function formatDocumentTitle(
  brand: string,
  ...parts: (string | null | undefined)[]
) {
  const cleanBrand = brand.trim()
  const segments: string[] = []
  for (const part of parts) {
    const trimmed = part?.trim()
    if (!trimmed) continue
    if (trimmed === cleanBrand || segments.includes(trimmed)) continue
    segments.push(trimmed)
  }
  if (cleanBrand) segments.push(cleanBrand)
  return segments.join(' · ')
}

/**
 * What a route change reads out: the document title without the trailing
 * brand ("Item · Screen"), or the brand alone when that is all there is.
 */
export function announcementText(title: string, brand: string) {
  const suffix = ` · ${brand.trim()}`
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title
}

/** How long a route change waits before reading out the new title. */
export const announceDelayMs = 300

/**
 * Reads the new screen's title out a moment after each route change, once a
 * detail screen or onboarding step has refined it (lazy screens and cached
 * data settle a little after the first commit); a slower load reads the screen
 * title. It clears first so the same words are read again: list → detail
 * screens that share a route title would otherwise stay silent. The title and
 * brand are read when the timer fires, so a language change in between does
 * not drop the announcement. The first route (page load) is not announced.
 */
export function createRouteAnnouncer({
  announce,
  readTitle,
  readBrand,
  delayMs = announceDelayMs,
}: {
  announce: (text: string) => void
  readTitle: () => string
  readBrand: () => string
  delayMs?: number
}) {
  let path: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    route(pathname: string) {
      if (path === undefined || path === pathname) {
        path = pathname
        return
      }
      path = pathname
      clearTimeout(timer)
      announce('')
      timer = setTimeout(
        () => announce(announcementText(readTitle(), readBrand())),
        delayMs,
      )
    },
    stop() {
      clearTimeout(timer)
    },
  }
}

/** Extracts the deepest route's `handle.titleKey` from React Router matches. */
export function routeTitleKey(
  matches: readonly { handle?: unknown }[],
): string | undefined {
  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = matches[i]?.handle
    if (
      handle &&
      typeof handle === 'object' &&
      'titleKey' in handle &&
      typeof (handle as RouteTitleHandle).titleKey === 'string'
    ) {
      return (handle as RouteTitleHandle).titleKey
    }
  }
  return undefined
}

/**
 * Sets `document.title` for detail/dynamic screens. Runs in `useEffect` (after
 * RootLayout's `useLayoutEffect` route default), so loaded item titles always
 * win and loading/error states fall back cleanly to the screen title.
 */
export function useDocumentTitle(...parts: (string | null | undefined)[]) {
  const { t, i18n } = useTranslation()
  const title = formatDocumentTitle(t('common.brand'), ...parts)
  useEffect(() => {
    document.title = title
  }, [title, i18n.language])
}
