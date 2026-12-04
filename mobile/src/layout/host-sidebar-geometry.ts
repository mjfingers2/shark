import { HOST_SIDEBAR_MAX_WIDTH, HOST_SIDEBAR_MIN_WIDTH } from '../storage/preferences'
import { spacing } from '../theme/mobile-theme'

/** Room around the floating sidebar card on every side, the detail side included. */
export const FLOATING_SIDEBAR_GAP = spacing.sm

// Keep at least this much room for the detail pane when resizing the sidebar.
const MIN_DETAIL_WIDTH = 320

/**
 * Clamps the sidebar card's width to the current window so a smaller device retains usable detail
 * space; the gaps around the floating card count against the window too.
 */
export function clampSidebarToWindow(width: number, windowWidth: number): number {
  const hardMax = Math.max(
    HOST_SIDEBAR_MIN_WIDTH,
    Math.min(HOST_SIDEBAR_MAX_WIDTH, windowWidth - MIN_DETAIL_WIDTH - 2 * FLOATING_SIDEBAR_GAP)
  )
  const rounded = Number.isFinite(width) ? Math.round(width) : HOST_SIDEBAR_MIN_WIDTH
  return Math.min(hardMax, Math.max(HOST_SIDEBAR_MIN_WIDTH, rounded))
}
