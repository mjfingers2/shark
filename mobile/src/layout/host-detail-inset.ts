import { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'

/**
 * How far the detail pane's content sits from the window's left edge while a floating sidebar card
 * lies over it. Null when nothing floats there.
 */
export const HostDetailInsetContext = createContext<SharedValue<number> | null>(null)

export function useHostDetailInset(): SharedValue<number> | null {
  return useContext(HostDetailInsetContext)
}

/**
 * Stretches a bar back under the floating card without moving what it holds: the band starts
 * `inset` further left and takes that width back as padding, so only its surface runs on behind the
 * card. A zero or unusable inset leaves the bar exactly where it was.
 */
export function bandBehindCardStyle(inset: number): { marginLeft: number; paddingLeft: number } {
  'worklet'
  if (!Number.isFinite(inset) || inset <= 0) {
    return { marginLeft: 0, paddingLeft: 0 }
  }
  return { marginLeft: -inset, paddingLeft: inset }
}

/**
 * How far the floating card covers the host area the web page draws, in page points. Zero when no
 * card lies over it. The page cannot see the native card, so the shell publishes this as the page's
 * left safe-area inset and the page's own bars stretch back under it.
 */
export const HostDetailOverlapContext = createContext<number>(0)

export function useHostDetailOverlap(): number {
  return useContext(HostDetailOverlapContext)
}

/**
 * Pulls a view back out of its parent's card padding so it spans the window again: a stretched flex
 * child grows by the negative margin, so the view paints under the card and positions its own
 * content from the inset it is told about. A zero or unusable inset leaves the view where it was.
 */
export function stretchUnderCardStyle(inset: number): { marginLeft: number } {
  'worklet'
  return { marginLeft: !Number.isFinite(inset) || inset <= 0 ? 0 : -inset }
}
