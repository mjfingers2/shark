import type { LeftSidebarLayout } from '../../../../shared/ui-chrome-types'

// Why (Shark): with "everything floating", the right sidebar is a glass card too, standing over the
// panes, which run on to the window's right edge beneath it. The 8px gap matches right-2/bottom-2.
const FLOATING_RIGHT_SIDEBAR_GAP_PX = 8

/** The open right card: inset from the window, rounded like the left one, glass over the panes. */
export const FLOATING_RIGHT_SIDEBAR_CLASS_NAME =
  'fixed top-1.5 bottom-2 right-2 z-30 flex overflow-hidden rounded-[18px] border border-black/10 dark:border-white/10 bg-sidebar/80 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.3)]'

/** Page-wide custom property: how much of the window's right side the open card covers. */
export const FLOATING_RIGHT_CARD_WIDTH_PROPERTY = '--shark-right-card-width'

/** True while the open right sidebar floats over the panes instead of taking a column. */
export function isRightSidebarOverPanes(
  layout: LeftSidebarLayout,
  rightSidebarOpen: boolean
): boolean {
  return layout === 'floating-all' && rightSidebarOpen
}

/** Room the floating right card takes from the window's right side: its panel and both gaps. */
export function getFloatingRightCardWidth(panelWidth: number): number {
  const width = Number.isFinite(panelWidth) ? Math.max(0, panelWidth) : 0
  return width === 0 ? 0 : width + 2 * FLOATING_RIGHT_SIDEBAR_GAP_PX
}
