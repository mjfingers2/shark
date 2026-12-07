import type React from 'react'
import { useAppStore } from '@/store'
import {
  getTabStripLeftReserve,
  resolveLeftSidebarLayout
} from '@/components/sidebar/sidebar-floating-card'
import { trackSidebarLiveWidth } from '@/components/sidebar/sidebar-live-width'
import { isRightSidebarOverPanes } from '@/components/right-sidebar/right-sidebar-floating-card'

// Electron's drag hit-test honours no-drag only on DOM descendants, not z-index siblings.
type NoDragStyle = React.CSSProperties & { WebkitAppRegion: 'no-drag' }

/**
 * Keeps the top-left tab strip clear of what lies over it: the folded sidebar's header, or (Shark)
 * the whole floating card. No-drag, so the header's toggle stays clickable.
 */
export function TabStripLeftSpacer({ enabled }: { enabled: boolean }): React.JSX.Element | null {
  const reserve = useAppStore((s) =>
    getTabStripLeftReserve(resolveLeftSidebarLayout(s.settings?.leftSidebarLayout), s.sidebarOpen)
  )
  if (!enabled || reserve === null) {
    return null
  }
  const style: NoDragStyle = { width: reserve, WebkitAppRegion: 'no-drag' }
  // The floating card's live width reaches only elements that register for it.
  return <div ref={trackSidebarLiveWidth} className="shrink-0" style={style} />
}

/** Shark: the top-right strip runs on under a floating right card; its actions stay clear of it. */
export function TabStripRightCardSpacer({
  enabled
}: {
  enabled: boolean
}): React.JSX.Element | null {
  const overStrip = useAppStore((s) =>
    isRightSidebarOverPanes(
      resolveLeftSidebarLayout(s.settings?.leftSidebarLayout),
      s.rightSidebarOpen
    )
  )
  if (!enabled || !overStrip) {
    return null
  }
  return (
    <div className="shrink-0" style={{ width: 'var(--shark-right-card-width, 0px)' }} aria-hidden />
  )
}
