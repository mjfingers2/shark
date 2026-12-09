import type { LeftSidebarLayout } from '../../../../shared/ui-chrome-types'

// Why (Shark): the open worktree sidebar can float as a glass card over the panes, which run on to
// the window's left edge beneath it, or stay docked beside them as it used to; either folds away.
// The gap matches Tailwind's m-2.
const FLOATING_SIDEBAR_GAP_PX = 8

// rounded-[18px]: a macOS window's 26px corner less the 8px gap, so the card's curve nests inside
// the window's and runs parallel to it. The gap also matches Tailwind's left-2/bottom-2.
const DOCKED_CLASS_NAME = 'bg-worktree-sidebar'
/**
 * The open floating card: the whole left column, window controls included, standing from the top
 * of the window to the bottom over everything that spans it. Glass: a see-through tint that blurs
 * what lies behind, a thin rim, and light along the top edge.
 */
export const FLOATING_SIDEBAR_COLUMN_CLASS_NAME =
  'fixed top-1.5 bottom-2 left-2 z-30 flex flex-col rounded-[18px] border border-black/10 dark:border-white/10 bg-worktree-sidebar/80 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.3)]'
// The list inside the open card is see-through and rounds its own foot: the card no longer clips, so
// its resize edge can reach past it. The folded strip keeps the tint while it slides shut.
const FLOATING_OPEN_CLASS_NAME = 'bg-transparent rounded-b-[17px]'
const FLOATING_FOLDED_CLASS_NAME = 'bg-worktree-sidebar/80'
// Why: a drag resize writes the width every frame, so easing it there would make the card lag the pointer.
const MOTION_CLASS_NAME = 'transition-[width] duration-200 ease-out motion-reduce:transition-none'

/** Surface classes for the worktree sidebar in the chosen layout, open or folded. */
export function getSidebarCardClassName(
  layout: LeftSidebarLayout,
  isOpen: boolean,
  isResizing: boolean
): string {
  const surface =
    layout === 'docked'
      ? DOCKED_CLASS_NAME
      : isOpen
        ? FLOATING_OPEN_CLASS_NAME
        : FLOATING_FOLDED_CLASS_NAME
  return isResizing ? surface : `${surface} ${MOTION_CLASS_NAME}`
}

/** True while the open floating card lies over the panes rather than taking a column of its own. */
export function isSidebarOverPanes(layout: LeftSidebarLayout, sidebarOpen: boolean): boolean {
  return layout !== 'docked' && sidebarOpen
}

/**
 * Room the top-left tab strip keeps clear for what lies over it: the folded sidebar's header, or the
 * whole floating card and its gaps. Null when nothing covers the strip (a docked open sidebar).
 */
export function getTabStripLeftReserve(
  layout: LeftSidebarLayout,
  sidebarOpen: boolean
): string | null {
  if (!sidebarOpen) {
    return 'var(--collapsed-sidebar-header-width)'
  }
  return isSidebarOverPanes(layout, sidebarOpen) ? 'var(--workspace-sidebar-live-width)' : null
}

/** Width the sidebar and its gaps take from the window, where drawers that open beside it start. */
export function getSidebarOuterWidth(layout: LeftSidebarLayout, cardWidth: number): number {
  const width = Number.isFinite(cardWidth) ? Math.max(0, cardWidth) : 0
  return layout === 'docked' || width === 0 ? width : width + 2 * FLOATING_SIDEBAR_GAP_PX
}

/** A stored layout, or floating for one never saved or not understood. */
export function resolveLeftSidebarLayout(value: unknown): LeftSidebarLayout {
  return value === 'docked' || value === 'floating-all' ? value : 'floating'
}
