import type { LeftSidebarLayout } from '../../../../shared/ui-chrome-types'

// Why (Shark): the open worktree sidebar can float as a glass card inset from the window and the
// panes, or stay docked to the edge as it used to; either folds away to nothing.
// The gap matches Tailwind's m-2.
const FLOATING_SIDEBAR_GAP_PX = 8

// A macOS window's rounded corner; the card nests inside it by the gap, so its curve is this less
// the gap and runs parallel to the window's (rounded-[18px] below).
const WINDOW_CORNER_RADIUS_PX = 26
export const FLOATING_SIDEBAR_RADIUS_PX = WINDOW_CORNER_RADIUS_PX - FLOATING_SIDEBAR_GAP_PX

const DOCKED_CLASS_NAME = 'bg-worktree-sidebar'
// Glass: a see-through tint that blurs what lies behind, a thin rim, and light along the top edge.
const FLOATING_OPEN_CLASS_NAME =
  'm-2 rounded-[18px] border border-black/10 dark:border-white/10 bg-worktree-sidebar/80 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.3)]'
const FLOATING_FOLDED_CLASS_NAME = 'm-0 border-0 bg-worktree-sidebar/80'
// Why: a drag resize writes the width every frame, so easing it there would make the card lag the pointer.
const MOTION_CLASS_NAME =
  'transition-[width,margin] duration-200 ease-out motion-reduce:transition-none'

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

/** Width the sidebar and its gaps take from the window, where drawers that open beside it start. */
export function getSidebarOuterWidth(layout: LeftSidebarLayout, cardWidth: number): number {
  const width = Number.isFinite(cardWidth) ? Math.max(0, cardWidth) : 0
  return layout === 'docked' || width === 0 ? width : width + 2 * FLOATING_SIDEBAR_GAP_PX
}

/** A stored layout, or floating for one never saved or not understood. */
export function resolveLeftSidebarLayout(value: unknown): LeftSidebarLayout {
  return value === 'docked' ? 'docked' : 'floating'
}
