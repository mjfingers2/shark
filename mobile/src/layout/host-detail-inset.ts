import { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'

/**
 * How far the detail pane's content must start from the window's left edge so the floating sidebar
 * card never covers it. Null while nothing floats over the detail, or while the layout pads the
 * whole pane instead.
 */
export const HostDetailInsetContext = createContext<SharedValue<number> | null>(null)

export function useHostDetailInset(): SharedValue<number> | null {
  return useContext(HostDetailInsetContext)
}

/**
 * Whether the screen on `pathname` indents its own content around a floating sidebar card. Such a
 * screen keeps its bars and surfaces running the window's full width, with the card over them; every
 * other screen lets the layout pad the whole detail pane instead.
 */
export function shouldScreenOwnSidebarInset(pathname: string): boolean {
  return /\/session(\/|$)/.test(pathname)
}
