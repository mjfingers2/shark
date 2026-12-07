// Why (Shark): a floating sidebar card lies over the panes, which keep running to the window's left
// edge beneath it; only their content steps past the card so nothing is hidden under the glass.

/** Custom property a chat root pads its left side by, so its column clears the floating card. */
export const FLOATING_SIDEBAR_INSET_PROPERTY = '--shark-floating-inset'

/**
 * How far a pane whose left edge sits `paneLeftPx` from the window must pad its content to clear the
 * floating card: the card's live width less that offset, never below zero. The pane itself still
 * runs under the card, so its background carries on beneath the glass.
 */
export function getFloatingSidebarContentInset(paneLeftPx: number): string {
  const left = Number.isFinite(paneLeftPx) ? Math.max(0, Math.round(paneLeftPx)) : 0
  return `max(0px, calc(var(--workspace-sidebar-live-width, 0px) - ${left}px))`
}

/** Custom property a chat root pads its right side by, so its column clears a floating right card. */
export const FLOATING_SIDEBAR_INSET_RIGHT_PROPERTY = '--shark-floating-inset-right'

/**
 * How far a pane whose right edge sits `paneRightGapPx` short of the window's right edge must pad its
 * content to clear the floating right card: the card's width less that gap, never below zero.
 */
export function getFloatingRightCardContentInset(paneRightGapPx: number): string {
  const gap = Number.isFinite(paneRightGapPx) ? Math.max(0, Math.round(paneRightGapPx)) : 0
  return `max(0px, calc(var(--shark-right-card-width, 0px) - ${gap}px))`
}
