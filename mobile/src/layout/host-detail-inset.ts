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
