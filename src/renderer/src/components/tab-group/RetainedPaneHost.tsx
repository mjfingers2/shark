import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SYNC_FIT_PANES_EVENT } from '@/constants/terminal'
import { tabGroupBodyAnchorName } from './tab-group-body-anchor'
import { subscribeTabGroupBodyRect, type TabGroupBodyRect } from './tab-group-body-geometry'
import { UNFOCUSED_SPLIT_GROUP_OPACITY } from './split-group-dim'
import {
  FLOATING_SIDEBAR_INSET_PROPERTY,
  FLOATING_SIDEBAR_INSET_RIGHT_PROPERTY,
  getFloatingRightCardContentInset,
  getFloatingSidebarContentInset
} from './floating-sidebar-pane-inset'
import { isRightSidebarOverPanes } from '@/components/right-sidebar/right-sidebar-floating-card'
import { useAppStore } from '@/store'
import {
  isSidebarOverPanes,
  resolveLeftSidebarLayout
} from '@/components/sidebar/sidebar-floating-card'
import { trackSidebarLiveWidth } from '@/components/sidebar/sidebar-live-width'

const HAS_CSS_ANCHOR_POSITIONING =
  typeof CSS !== 'undefined' &&
  CSS.supports('position-anchor', '--orca-terminal-overlay-probe') &&
  CSS.supports('top', 'anchor(--orca-terminal-overlay-probe top)') &&
  CSS.supports('width', 'anchor-size(--orca-terminal-overlay-probe width)')
// Shark: how far a terminal's inner box steps past a floating sidebar card.
const TERMINAL_INSET_PROPERTY = '--shark-terminal-inset'
const TERMINAL_INSET_RIGHT_PROPERTY = '--shark-terminal-inset-right'
const MIN_OVERLAY_FIT_WIDTH_PX = 48
const MIN_OVERLAY_FIT_HEIGHT_PX = 24

function shouldUseCssAnchorPositioning(): boolean {
  return (
    HAS_CSS_ANCHOR_POSITIONING &&
    (globalThis as { __ORCA_WEB_CLIENT__?: boolean }).__ORCA_WEB_CLIENT__ !== true
  )
}

type RetainedPaneHostProps = {
  groupId: string | undefined
  isVisible: boolean
  measureWhileHidden?: boolean
  fitTerminal?: boolean
  /** Unfocused side of a split: overlays sit outside the group's DOM, so they take its dim here. */
  dimmed?: boolean
  onFocusOwningGroup?: (groupId: string) => void
  children: React.ReactNode
  'data-terminal-overlay-tab-id'?: string
  'data-structured-agent-session-overlay-tab-id'?: string
}

export function RetainedPaneHost({
  groupId,
  isVisible,
  measureWhileHidden = false,
  fitTerminal = false,
  dimmed = false,
  onFocusOwningGroup,
  children,
  ...identity
}: RetainedPaneHostProps): React.JSX.Element {
  const anchorName = groupId !== undefined ? tabGroupBodyAnchorName(groupId) : undefined
  const overlayRef = useRef<HTMLDivElement | null>(null)
  // Shark: panes run on under a floating sidebar card; their content steps past it.
  const sidebarOverPanes = useAppStore((s) =>
    isSidebarOverPanes(resolveLeftSidebarLayout(s.settings?.leftSidebarLayout), s.sidebarOpen)
  )
  const rightCardOverPanes = useAppStore((s) =>
    isRightSidebarOverPanes(
      resolveLeftSidebarLayout(s.settings?.leftSidebarLayout),
      s.rightSidebarOpen
    )
  )
  const [paneLeftPx, setPaneLeftPx] = useState(0)
  const [paneRightGapPx, setPaneRightGapPx] = useState(0)
  useLayoutEffect(() => {
    const host = overlayRef.current
    if ((!sidebarOverPanes && !rightCardOverPanes) || !host) {
      return
    }
    const measure = (): void => {
      const rect = host.getBoundingClientRect()
      setPaneLeftPx(rect.left)
      setPaneRightGapPx(window.innerWidth - rect.right)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [sidebarOverPanes, rightCardOverPanes, isVisible])
  const untrackLiveWidthRef = useRef<(() => void) | undefined>(undefined)
  const setOverlayRef = useCallback(
    (node: HTMLDivElement | null) => {
      overlayRef.current = node
      untrackLiveWidthRef.current?.()
      // The card's live width reaches only elements that register for it.
      untrackLiveWidthRef.current = sidebarOverPanes ? trackSidebarLiveWidth(node) : undefined
    },
    [sidebarOverPanes]
  )
  const [measuredFallbackRect, setMeasuredFallbackRect] = useState<TabGroupBodyRect | null>(null)
  // Why: a hidden host renders display:none, so it has no use for group geometry until shown.
  const measuresFallbackRect =
    groupId !== undefined && !shouldUseCssAnchorPositioning() && (isVisible || measureWhileHidden)
  // Measure before mounting child xterms: child layout effects run first and would fit a placeholder rectangle.
  const [awaitsFirstFallbackRect, setAwaitsFirstFallbackRect] = useState(measuresFallbackRect)
  useLayoutEffect(() => {
    const container = overlayRef.current?.parentElement
    if (!measuresFallbackRect || groupId === undefined || !container) {
      setAwaitsFirstFallbackRect(false)
      return
    }
    return subscribeTabGroupBodyRect(groupId, container, (rect) => {
      setMeasuredFallbackRect(rect)
      setAwaitsFirstFallbackRect(false)
    })
  }, [groupId, measuresFallbackRect])

  useLayoutEffect(() => {
    if (!fitTerminal || !isVisible || !anchorName) {
      return
    }
    const dispatchFitIfMeasurable = (): void => {
      const rect = overlayRef.current?.getBoundingClientRect()
      if (
        !rect ||
        rect.width < MIN_OVERLAY_FIT_WIDTH_PX ||
        rect.height < MIN_OVERLAY_FIT_HEIGHT_PX
      ) {
        return
      }
      window.dispatchEvent(new Event(SYNC_FIT_PANES_EVENT))
    }

    // Wait for real overlay dimensions after visibility changes so PTYs cannot remain fitted to a stale tiny width.
    const frameId = requestAnimationFrame(() => {
      dispatchFitIfMeasurable()
    })
    const retryId = window.setTimeout(() => {
      dispatchFitIfMeasurable()
    }, 50)
    const settledRetryId = window.setTimeout(() => {
      dispatchFitIfMeasurable()
    }, 150)
    return () => {
      cancelAnimationFrame(frameId)
      window.clearTimeout(retryId)
      window.clearTimeout(settledRetryId)
    }
  }, [anchorName, fitTerminal, isVisible, measuredFallbackRect])

  const visibleOpacity = dimmed ? UNFOCUSED_SPLIT_GROUP_OPACITY : 1
  const style: React.CSSProperties = useMemo(
    () =>
      anchorName && shouldUseCssAnchorPositioning()
        ? {
            position: 'absolute',
            positionAnchor: anchorName,
            // An unresolved anchor must stay clipped instead of painting a content-sized pane.
            top: `anchor(${anchorName} top, 0px)`,
            left: `anchor(${anchorName} left, 0px)`,
            width: `anchor-size(${anchorName} width, 0px)`,
            height: `anchor-size(${anchorName} height, 0px)`,
            display: isVisible || measureWhileHidden ? 'flex' : 'none',
            opacity: isVisible ? visibleOpacity : 0,
            pointerEvents: isVisible ? 'auto' : 'none'
          }
        : anchorName
          ? {
              // Without CSS anchors, measure the group body so terminals fit real geometry without covering its tab strip.
              position: 'absolute',
              top: measuredFallbackRect?.top ?? 32,
              left: measuredFallbackRect?.left ?? 0,
              width: measuredFallbackRect?.width ?? '100%',
              height: measuredFallbackRect?.height ?? 'calc(100% - 32px)',
              display: isVisible || measureWhileHidden ? 'flex' : 'none',
              opacity: isVisible ? visibleOpacity : 0,
              pointerEvents: isVisible ? 'auto' : 'none'
            }
          : {
              position: 'absolute',
              top: 0,
              left: 0,
              width: 0,
              height: 0,
              display: 'none',
              pointerEvents: 'none'
            },
    [anchorName, isVisible, measuredFallbackRect, measureWhileHidden, visibleOpacity]
  )
  const hostStyle = useMemo<React.CSSProperties>(() => {
    if (!sidebarOverPanes && !rightCardOverPanes) {
      return style
    }
    const leftInset = sidebarOverPanes ? getFloatingSidebarContentInset(paneLeftPx) : '0px'
    const rightInset = rightCardOverPanes ? getFloatingRightCardContentInset(paneRightGapPx) : '0px'
    // A terminal lays its panes out to fill their box, so its inner box steps aside instead (a chat
    // view inside it then needs no pad of its own); a chat root pads its content from the
    // properties, so its canvas still fills the space under the cards.
    const insets: Record<string, string> = fitTerminal
      ? { [TERMINAL_INSET_PROPERTY]: leftInset, [TERMINAL_INSET_RIGHT_PROPERTY]: rightInset }
      : {
          [FLOATING_SIDEBAR_INSET_PROPERTY]: leftInset,
          [FLOATING_SIDEBAR_INSET_RIGHT_PROPERTY]: rightInset
        }
    return { ...style, ...insets }
  }, [fitTerminal, paneLeftPx, paneRightGapPx, rightCardOverPanes, sidebarOverPanes, style])
  const focusGroup = useCallback(() => {
    if (groupId !== undefined && onFocusOwningGroup) {
      onFocusOwningGroup(groupId)
    }
  }, [groupId, onFocusOwningGroup])

  return (
    <div
      ref={setOverlayRef}
      style={hostStyle}
      // Pane-local layers cannot compete with app notifications or escape their split rectangle.
      // Under a floating card, a terminal showing its chat view paints that strip as the chat canvas.
      className="isolate z-10 min-h-0 min-w-0 overflow-hidden [&:has(.native-chat-appearance)]:bg-chat-canvas"
      data-retained-pane-host=""
      {...identity}
      inert={!isVisible}
      aria-hidden={!isVisible}
      onPointerDown={focusGroup}
      onFocusCapture={focusGroup}
    >
      {awaitsFirstFallbackRect ? null : fitTerminal ? (
        // Always present for terminals, so folding the card never remounts an xterm.
        <div
          className="relative flex min-h-0 min-w-0 flex-1"
          style={{
            marginLeft: `var(${TERMINAL_INSET_PROPERTY}, 0px)`,
            marginRight: `var(${TERMINAL_INSET_RIGHT_PROPERTY}, 0px)`
          }}
        >
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  )
}
