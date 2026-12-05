import { HOST_SIDEBAR_MAX_WIDTH, HOST_SIDEBAR_MIN_WIDTH } from '../storage/preferences'
import { concentricRadius, spacing } from '../theme/mobile-theme'

/** Room around the floating sidebar card on every side, the detail side included. */
export const FLOATING_SIDEBAR_GAP = spacing.sm

// A tablet's rounded screen corner, as drawn for the card; the card nests inside it, so its own curve
// is this less the gap and runs parallel to the screen's.
const SCREEN_CORNER_RADIUS = 32

/** The floating card's corner radius, concentric with the screen corner it sits beside. */
export const FLOATING_SIDEBAR_RADIUS = concentricRadius(SCREEN_CORNER_RADIUS, FLOATING_SIDEBAR_GAP)

// Keep at least this much room for the detail pane when resizing the sidebar.
const MIN_DETAIL_WIDTH = 320

/**
 * Clamps the sidebar card's width to the current window so a smaller device retains usable detail
 * space; the gaps around a floating card (none for a docked one) count against the window too.
 */
export function clampSidebarToWindow(
  width: number,
  windowWidth: number,
  gap: number = FLOATING_SIDEBAR_GAP
): number {
  const hardMax = Math.max(
    HOST_SIDEBAR_MIN_WIDTH,
    Math.min(HOST_SIDEBAR_MAX_WIDTH, windowWidth - MIN_DETAIL_WIDTH - 2 * gap)
  )
  const rounded = Number.isFinite(width) ? Math.round(width) : HOST_SIDEBAR_MIN_WIDTH
  return Math.min(hardMax, Math.max(HOST_SIDEBAR_MIN_WIDTH, rounded))
}

/**
 * Where the folding sidebar stands at `openness` (0 = folded away, 1 = fully open): the slot it
 * takes from the detail pane, and how far the card has slid left out of view.
 */
export function getFoldingSidebarFrame(
  openness: number,
  slotWidth: number
): { slotWidth: number; cardOffset: number } {
  'worklet'
  const clamped = Number.isFinite(openness) ? Math.min(1, Math.max(0, openness)) : 1
  return { slotWidth: slotWidth * clamped, cardOffset: -slotWidth * (1 - clamped) }
}
