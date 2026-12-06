import { useState } from 'react'
import { Image, Modal, Pressable, Text, TextInput, View } from 'react-native'
import { House, Maximize2, Minimize2, SendHorizontal, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { colors, radii, spacing, typography } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'
import { useMobileColorScheme } from '../theme/use-mobile-color-scheme'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { mapTapToPicture } from './test-screen-tap'
import { useMobileTestScreenFrames } from './use-mobile-test-screen-frames'

export type MobileTestScreenTarget = { id: string; name: string }

/** Shark: a live view of a desktop test screen (iPhone simulator or a Mac app) that taps drive. */
export function MobileTestScreenViewer({
  client,
  worktreeId,
  target,
  onClose
}: {
  client: RpcClient | null
  worktreeId: string
  target: MobileTestScreenTarget | null
  onClose: () => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const insets = useSafeAreaInsets()
  const [fullscreen, setFullscreen] = useState(false)
  const [draft, setDraft] = useState('')
  const [box, setBox] = useState({ width: 0, height: 0 })
  const { frame, error, send } = useMobileTestScreenFrames({
    client,
    worktreeId,
    screen: target?.id ?? null
  })
  const isPhone = target?.id === 'phone'
  const fullscreenLabel = fullscreen
    ? t('shark.testScreen.exitFullscreen', 'Exit full screen')
    : t('shark.testScreen.fullscreen', 'Full screen')
  const close = () => {
    setFullscreen(false)
    onClose()
  }
  const submitDraft = () => {
    if (draft) {
      send({ kind: 'text', text: draft })
      setDraft('')
    }
    send({ kind: 'key', key: 'return' })
  }

  return (
    <Modal visible={target !== null} animationType="slide" onRequestClose={close}>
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
              {frame?.title || target?.name || ''}
            </Text>
            {isPhone ? (
              <Pressable
                onPress={() => send({ kind: 'home' })}
                accessibilityRole="button"
                accessibilityLabel={t('shark.testScreen.home', 'Home')}
                style={styles.iconButton}
              >
                <House size={18} color={colors.textPrimary} />
              </Pressable>
            ) : null}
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
        <Pressable
          style={styles.screen}
          onLayout={(event) => setBox(event.nativeEvent.layout)}
          onPress={(event) => {
            if (!frame) {
              return
            }
            const point = mapTapToPicture(
              { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY },
              box,
              frame
            )
            if (point) {
              send({ kind: 'tap', ...point })
            }
          }}
        >
          {frame ? (
            <Image source={{ uri: frame.uri }} resizeMode="contain" style={styles.picture} />
          ) : null}
          {!frame || error ? (
            <Text style={styles.status}>
              {error ?? t('shark.testScreen.connecting', 'Showing the screen…')}
            </Text>
          ) : null}
        </Pressable>
        {fullscreen ? (
          <Pressable
            onPress={() => setFullscreen(false)}
            accessibilityRole="button"
            accessibilityLabel={fullscreenLabel}
            style={[styles.floatingButton, { top: insets.top + spacing.sm }]}
          >
            <Minimize2 size={18} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.typeRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={submitDraft}
              placeholder={t('shark.testScreen.typeHint', 'Type into the app')}
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="send"
            />
            <Pressable
              onPress={submitDraft}
              accessibilityRole="button"
              accessibilityLabel={t('shark.testScreen.send', 'Send')}
              style={styles.iconButton}
            >
              <SendHorizontal size={18} color={colors.textPrimary} />
            </Pressable>
          </View>
        )}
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
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  picture: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  status: {
    color: colors.textSecondary,
    fontSize: typography.metaSize,
    textAlign: 'center',
    padding: spacing.lg
  },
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
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle
  },
  input: {
    flex: 1,
    height: 36,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgPanel,
    color: colors.textPrimary,
    fontSize: typography.bodySize
  }
}))
