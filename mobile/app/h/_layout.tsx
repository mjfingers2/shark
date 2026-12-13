import { useCallback, useEffect, useRef, useState } from 'react'
import { View, PanResponder, Platform } from 'react-native'
import { useGlobalSearchParams, usePathname } from 'expo-router'
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { colors } from '../../src/theme/mobile-theme'
import { themedStyleSheet } from '../../src/theme/themed-styles'
import { useMobileColorScheme } from '../../src/theme/use-mobile-color-scheme'
import { useResponsiveLayout } from '../../src/layout/responsive-layout'
import { useFoldSplit } from '../../src/layout/use-fold-split'
import {
  HOST_SIDEBAR_DEFAULT_WIDTH,
  HOST_SIDEBAR_MIN_WIDTH,
  loadHostSidebarWidth,
  saveHostSidebarWidth
} from '../../src/storage/preferences'
import { HostProtocolGate } from '../../src/components/host-connection/HostProtocolGate'
import { HostScreen } from '../../src/host-screen/HostScreen'
import { HostStack } from '../../src/navigation/host-stack'
import { HostSidebarRevealContext } from '../../src/layout/host-sidebar-reveal'
import {
  clampSidebarToWindow,
  FLOATING_SIDEBAR_GAP,
  FLOATING_SIDEBAR_RADIUS,
  getFoldingSidebarFrame
} from '../../src/layout/host-sidebar-geometry'
import { useHostSidebarStyle } from '../../src/storage/host-sidebar-style-preference'
import {
  HostDetailInsetContext,
  HostDetailOverlapContext,
  useHostDetailInset,
  useHostDetailOverlap
} from '../../src/layout/host-detail-inset'
import { useDrawerReducedMotion } from '../../src/components/bottom-drawer/bottom-drawer-constants'
import { HostAreaServingContext } from '../../src/mobile-web-shell/host-gates/host-area-serving'
import { usePageOwnsHostArea } from '../../src/mobile-web-shell/routing/page-owns-host-area'
import { isOverlayPageRoute } from '../../src/new-workspace/overlay-page-route'
import { MobileDictationHostProvider } from '../../src/dictation/mobile-dictation-host'
import { MobileDictationPillLayer } from '../../src/dictation/MobileDictationPill'

// Keep at least this much room for the detail pane when resizing the sidebar.
const MIN_DETAIL_WIDTH = 320
const RESIZE_EDGE_WIDTH = 24
const SIDEBAR_FOLD_DURATION_MS = 220

export default function HostGroupLayout() {
  useMobileColorScheme()
  // Wide layout = tablet/foldable canvas (see responsive-layout-metrics).
  const { isWideLayout, width: windowWidth } = useResponsiveLayout()
  const { hostId } = useGlobalSearchParams<{ hostId?: string }>()
  const pathname = usePathname()
  const overlayRoute = isOverlayPageRoute(pathname)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  // Keep the chosen width and clamp it per window, so a narrow pose (fold, rotation) never shrinks it for good.
  const [chosenSidebarWidth, setSidebarWidth] = useState(HOST_SIDEBAR_DEFAULT_WIDTH)
  // Settings → Shark picks a floating glass card or the old edge-docked column.
  const floating = useHostSidebarStyle() === 'floating'
  const sidebarGap = floating ? FLOATING_SIDEBAR_GAP : 0
  const sidebarGapRef = useRef(sidebarGap)
  sidebarGapRef.current = sidebarGap
  const sidebarWidth = clampSidebarToWindow(chosenSidebarWidth, windowWidth, sidebarGap)

  // Refs keep once-created PanResponder handlers reading current widths.
  const widthRef = useRef(sidebarWidth)
  widthRef.current = sidebarWidth
  const windowWidthRef = useRef(windowWidth)
  windowWidthRef.current = windowWidth
  const dragStartRef = useRef(sidebarWidth)

  useEffect(() => {
    let stale = false
    void loadHostSidebarWidth().then((saved) => {
      if (!stale) {
        setSidebarWidth(saved)
      }
    })
    return () => {
      stale = true
    }
  }, [])

  const hideSidebar = useCallback(() => setSidebarOpen(false), [])
  const revealSidebar = useCallback(() => setSidebarOpen(true), [])
  const [hostAreaServing, setHostAreaServing] = useState(false)
  const pageOwnsHostArea = usePageOwnsHostArea()
  // A page served inside someone else's host area draws no card of its own but still sits beside
  // theirs, so it passes their cover down instead of replacing it with none.
  const coverAround = useHostDetailInset()
  const coverAroundWidth = useHostDetailOverlap()
  // One owner: the page only with its init fact; natively all but a host route its page is serving.
  const sidebarDrawnHere =
    Platform.OS === 'web' ? pageOwnsHostArea : !(pathname === `/h/${hostId}` && hostAreaServing)
  const showSidebar = isWideLayout && !!hostId && sidebarDrawnHere
  const detailHasContent = !!hostId && pathname !== `/h/${hostId}`
  // Book posture: the sidebar takes the half before the fold and the detail the half after it, so
  // the terminal never runs across the crease.
  const foldSplit = useFoldSplit()
  const foldSidebarWidth =
    showSidebar &&
    foldSplit?.axis === 'vertical' &&
    foldSplit.start >= HOST_SIDEBAR_MIN_WIDTH &&
    foldSplit.size - foldSplit.end >= MIN_DETAIL_WIDTH
      ? foldSplit.start
      : null
  const foldGap = foldSidebarWidth === null || !foldSplit ? 0 : foldSplit.end - foldSplit.start
  const canCollapseSidebar = showSidebar && detailHasContent && foldSidebarWidth === null
  const sidebarShown = sidebarOpen || foldSidebarWidth !== null
  const sidebarSlotWidth = foldSidebarWidth ?? sidebarWidth + 2 * sidebarGap

  // The floating card slides out to the left and back in; the detail pane grows into its place.
  const reducedMotion = useDrawerReducedMotion()
  const sidebarOpenness = useSharedValue(sidebarShown ? 1 : 0)
  useEffect(() => {
    const target = sidebarShown ? 1 : 0
    sidebarOpenness.value = reducedMotion
      ? target
      : withTiming(target, { duration: SIDEBAR_FOLD_DURATION_MS, easing: Easing.out(Easing.cubic) })
  }, [sidebarShown, reducedMotion, sidebarOpenness])
  // Why: a drag resize changes the width every frame; a plain captured number goes stale in the web
  // build's animated styles, leaving the slot at its old width while the card grows past it.
  const sidebarSlotWidthValue = useSharedValue(sidebarSlotWidth)
  useEffect(() => {
    sidebarSlotWidthValue.value = sidebarSlotWidth
  }, [sidebarSlotWidth, sidebarSlotWidthValue])
  // Floating: the card lies over the detail, which runs to the screen's left edge beneath it and only
  // pads its content past the card. Book posture keeps the split at the fold instead.
  const sidebarOverDetail = floating && showSidebar && foldSidebarWidth === null
  const detailInset = useDerivedValue(
    () => getFoldingSidebarFrame(sidebarOpenness.value, sidebarSlotWidthValue.value).slotWidth,
    [sidebarOpenness, sidebarSlotWidthValue]
  )
  const detailPadStyle = useAnimatedStyle(
    () => ({
      paddingLeft: getFoldingSidebarFrame(sidebarOpenness.value, sidebarSlotWidthValue.value)
        .slotWidth
    }),
    [sidebarOpenness, sidebarSlotWidthValue]
  )
  const sidebarSlotStyle = useAnimatedStyle(
    () => ({
      width: getFoldingSidebarFrame(sidebarOpenness.value, sidebarSlotWidthValue.value).slotWidth
    }),
    [sidebarOpenness, sidebarSlotWidthValue]
  )
  const sidebarCardStyle = useAnimatedStyle(
    () => ({
      width: sidebarSlotWidthValue.value,
      transform: [
        {
          translateX: getFoldingSidebarFrame(sidebarOpenness.value, sidebarSlotWidthValue.value)
            .cardOffset
        }
      ]
    }),
    [sidebarOpenness, sidebarSlotWidthValue]
  )

  // Base host detail is a placeholder; hiding its sidebar would leave nothing useful.
  useEffect(() => {
    if (showSidebar && !detailHasContent) {
      setSidebarOpen(true)
    }
  }, [detailHasContent, showSidebar])

  // Use an overlaid leaf drag handle: Android ScrollView/FlatList captures touches before a parent PanResponder.
  // Claim start/capture because nothing lies beneath the handle; keep it off the sidebar container.
  const resizer = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragStartRef.current = widthRef.current
      },
      onPanResponderMove: (_evt, g) => {
        setSidebarWidth(
          clampSidebarToWindow(
            dragStartRef.current + g.dx,
            windowWidthRef.current,
            sidebarGapRef.current
          )
        )
      },
      onPanResponderRelease: () => {
        void saveHostSidebarWidth(widthRef.current)
      },
      onPanResponderTerminate: () => {
        void saveHostSidebarWidth(widthRef.current)
      }
    })
  ).current

  // Keep detail Stack at a stable tree position so fold/rotation cannot remount navigation.
  return (
    <HostProtocolGate hostId={hostId} transparentWhilePending={overlayRoute}>
      {/* One dictation per host document, outliving the session screen that started it. */}
      <MobileDictationHostProvider>
        <View style={[styles.row, overlayRoute && styles.transparent]}>
          {showSidebar ? (
            // The slot keeps the fold's split and folds to nothing; the card floats inside it, clear of every edge.
            <Animated.View
              style={[
                styles.sidebarSlot,
                sidebarOverDetail && styles.sidebarSlotOverDetail,
                sidebarSlotStyle
              ]}
              pointerEvents={sidebarShown ? 'auto' : 'none'}
              aria-hidden={!sidebarShown}
            >
              <Animated.View
                style={[
                  styles.sidebarFrame,
                  floating && styles.sidebarFrameFloating,
                  sidebarCardStyle
                ]}
              >
                <View style={[styles.sidebarCard, floating && styles.sidebarCardFloating]}>
                  <HostScreen
                    embedded
                    hostId={hostId}
                    onHideSidebar={canCollapseSidebar ? hideSidebar : undefined}
                  />
                  {/* A glass rim: light catches the top edge and a faint sheen fades down the card. */}
                  {floating ? <View pointerEvents="none" style={styles.sidebarGlass} /> : null}
                </View>
                {/* Edge drag handle captures Android gestures above the list. */}
                {foldSidebarWidth === null ? (
                  <View style={styles.resizeHandle} {...resizer.panHandlers} />
                ) : null}
              </Animated.View>
            </Animated.View>
          ) : null}
          {foldGap > 0 ? <View style={{ width: foldGap }} /> : null}
          <Animated.View
            style={[
              styles.detail,
              sidebarOverDetail && styles.detailUnderSidebar,
              sidebarOverDetail && detailPadStyle
            ]}
          >
            <HostAreaServingContext.Provider value={setHostAreaServing}>
              <HostSidebarRevealContext.Provider
                value={
                  showSidebar && !sidebarOpen && foldSidebarWidth === null ? revealSidebar : null
                }
              >
                <HostDetailInsetContext.Provider
                  value={sidebarOverDetail ? detailInset : coverAround}
                >
                  {/* The web page draws its own bars and cannot see this card; tell it how far the card covers it. */}
                  <HostDetailOverlapContext.Provider
                    value={sidebarOverDetail && sidebarShown ? sidebarSlotWidth : coverAroundWidth}
                  >
                    <HostStack animation={showSidebar ? 'none' : 'default'} />
                  </HostDetailOverlapContext.Provider>
                </HostDetailInsetContext.Provider>
              </HostSidebarRevealContext.Provider>
            </HostAreaServingContext.Provider>
          </Animated.View>
        </View>
        <MobileDictationPillLayer />
      </MobileDictationHostProvider>
    </HostProtocolGate>
  )
}

const styles = themedStyleSheet(() => ({
  row: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.bgBase
  },
  transparent: {
    backgroundColor: 'transparent'
  },
  sidebarSlot: {
    overflow: 'hidden'
  },
  sidebarSlotOverDetail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    elevation: 10
  },
  sidebarFrame: {
    flex: 1
  },
  sidebarFrameFloating: {
    padding: FLOATING_SIDEBAR_GAP
  },
  // Docked: the old edge column with its divider.
  sidebarCard: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.bgBase,
    borderRightWidth: 1,
    borderRightColor: colors.borderSubtle
  },
  sidebarCardFloating: {
    borderRightWidth: 0,
    borderRadius: FLOATING_SIDEBAR_RADIUS,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
  sidebarGlass: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: FLOATING_SIDEBAR_RADIUS,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderTopColor: 'rgba(255, 255, 255, 0.32)',
    experimental_backgroundImage:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0) 30%)'
  },
  // Elevated edge strip must sit above list to own Android drags.
  resizeHandle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: RESIZE_EDGE_WIDTH,
    zIndex: 20,
    elevation: 20
  },
  detail: {
    flex: 1,
    minWidth: 0
  },
  // The detail's own surface fills the strip under the card, so the screen reads as one sheet.
  detailUnderSidebar: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.bgBase
  }
}))
