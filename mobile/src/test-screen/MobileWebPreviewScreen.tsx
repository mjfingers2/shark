import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { Maximize2, Minimize2, RotateCw, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { colors, radii, spacing, typography } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'
import { useMobileColorScheme } from '../theme/use-mobile-color-scheme'
import { TestScreenWebFrame } from './TestScreenWebFrame'

export type MobileWebPreview = { id: string; url: string; outside: boolean; local: boolean }

/**
 * Shark: the web test screen as the phone runs it. The page loads straight from the computer's
 * dev server over Wi-Fi, so scrolling, typing and sound happen on the phone, not over a stream.
 */
export function MobileWebPreviewScreen({
  preview,
  onClose,
  onOpenOutside
}: {
  preview: MobileWebPreview | null
  onClose: () => void
  /** Asks the computer for an address that works away from its Wi-Fi. */
  onOpenOutside: () => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const insets = useSafeAreaInsets()
  const [fullscreen, setFullscreen] = useState(false)
  // Why: keying reloads and failures by url means a new preview starts clean with no stale frame.
  const [reloads, setReloads] = useState<{ url: string; count: number }>({ url: '', count: 0 })
  const [failed, setFailed] = useState<{ url: string; message: string } | null>(null)
  const url = preview?.url ?? ''
  const reloadKey = reloads.url === url ? reloads.count : 0
  const failure = failed?.url === url ? failed.message : null

  const fullscreenLabel = fullscreen
    ? t('shark.testScreen.exitFullscreen', 'Exit full screen')
    : t('shark.testScreen.fullscreen', 'Full screen')
  const close = () => {
    setFullscreen(false)
    onClose()
  }
  const reload = () => {
    setFailed(null)
    setReloads({ url, count: reloadKey + 1 })
  }

  return (
    <Modal visible={preview !== null} animationType="slide" onRequestClose={close}>
      <View
        style={[
          styles.root,
          { paddingTop: fullscreen ? 0 : insets.top, paddingBottom: fullscreen ? 0 : insets.bottom }
        ]}
      >
        {fullscreen ? null : (
          <View style={styles.header}>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel={t('shark.testScreen.close', 'Close')}
              style={styles.iconButton}
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.title} numberOfLines={1}>
              {preview?.url ?? ''}
            </Text>
            <Pressable
              onPress={reload}
              accessibilityRole="button"
              accessibilityLabel={t('shark.testScreen.reload', 'Reload')}
              style={styles.iconButton}
            >
              <RotateCw size={18} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => setFullscreen(true)}
              accessibilityRole="button"
              accessibilityLabel={fullscreenLabel}
              style={styles.iconButton}
            >
              <Maximize2 size={18} color={colors.textPrimary} />
            </Pressable>
          </View>
        )}
        <View style={styles.screen}>
          {preview ? (
            <TestScreenWebFrame
              url={preview.url}
              reloadKey={reloadKey}
              embed={preview.local}
              onFailed={(message) => setFailed({ url: preview.url, message })}
            />
          ) : null}
          {failure ? (
            <View style={styles.failure}>
              <Text style={styles.failureText}>
                {preview?.local === false
                  ? t('shark.testScreen.webPreviewSiteFailed', 'This page did not load.')
                  : preview?.outside === true
                    ? t(
                        'shark.testScreen.webPreviewOutsideFailed',
                        'The page did not load. Check that the dev server is running on the computer.'
                      )
                    : t(
                        'shark.testScreen.webPreviewFailed',
                        'The page did not load. Check that the dev server is running, or open it from outside the house if this device is on another network.'
                      )}
              </Text>
              <Text style={styles.failureDetail} numberOfLines={2}>
                {failure}
              </Text>
              {preview?.local === true && preview.outside === false ? (
                <Pressable
                  onPress={onOpenOutside}
                  accessibilityRole="button"
                  style={styles.failureAction}
                >
                  <Text style={styles.failureActionText}>
                    {t('shark.testScreen.openOutside', 'Open from outside the house')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
        {fullscreen ? (
          <Pressable
            onPress={() => setFullscreen(false)}
            accessibilityRole="button"
            accessibilityLabel={fullscreenLabel}
            style={[styles.floatingButton, { top: insets.top + spacing.sm }]}
          >
            <Minimize2 size={18} color={colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>
    </Modal>
  )
}

const styles = themedStyleSheet(() => ({
  root: { flex: 1, backgroundColor: colors.bgBase },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle
  },
  title: { flex: 1, color: colors.textPrimary, fontSize: typography.bodySize, fontWeight: '600' },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center'
  },
  screen: { flex: 1 },
  failure: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.xs,
    padding: spacing.lg,
    backgroundColor: colors.bgPanel
  },
  failureText: { color: colors.textPrimary, fontSize: typography.bodySize },
  failureDetail: { color: colors.textSecondary, fontSize: typography.metaSize },
  failureAction: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.bgBase
  },
  failureActionText: { color: colors.textPrimary, fontSize: typography.bodySize },
  floatingButton: {
    position: 'absolute',
    right: spacing.md,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPanel,
    opacity: 0.85
  }
}))
