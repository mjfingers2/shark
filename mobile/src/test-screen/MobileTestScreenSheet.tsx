import { useEffect, useRef, useState } from 'react'
import { Text } from 'react-native'
import { AppWindow, Globe, Smartphone } from 'lucide-react-native'
import { BottomDrawer } from '../components/bottom-drawer/BottomDrawer'
import { LIST_LEADING_INSET, ListGroup, ListRow } from '../components/list/ListGroup'
import { SheetHeader } from '../components/nav-bar/SheetHeader'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { colors, spacing, typography } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'
import { useMobileColorScheme } from '../theme/use-mobile-color-scheme'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { testScreenListRead } from './mobile-test-screen-operations'
import type { MobileTestScreenTarget } from './MobileTestScreenViewer'

type Listed = { macApps: MobileTestScreenTarget[]; phone: boolean } | null

/** Shark: the + menu's Test Screen choices: web, and the screens the computer has open. */
export function MobileTestScreenSheet({
  visible,
  client,
  worktreeId,
  canOpenWeb,
  onClose,
  onOpenWeb,
  onOpenScreen
}: {
  visible: boolean
  client: RpcClient | null
  worktreeId: string
  canOpenWeb: boolean
  onClose: () => void
  /** Runs after the sheet has gone, so it may open another modal. */
  onOpenWeb: () => void
  onOpenScreen: (target: MobileTestScreenTarget) => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const [listed, setListed] = useState<Listed>(null)
  const [failed, setFailed] = useState(false)
  const afterCloseRef = useRef<(() => void) | null>(null)
  const closeThen = (action: () => void) => {
    afterCloseRef.current = action
    onClose()
  }

  useEffect(() => {
    if (!visible || !client) {
      return
    }
    let cancelled = false
    testScreenListRead
      .request(client, { worktree: `id:${worktreeId}` }, { timeoutMs: 8_000 })
      .then((response) => testScreenListRead.interpret(response))
      .then(
        (reply) => {
          if (!cancelled) {
            setListed({ macApps: [...reply.macApps], phone: reply.phone })
            setFailed(false)
          }
        },
        () => {
          if (!cancelled) {
            setFailed(true)
          }
        }
      )
    return () => {
      cancelled = true
    }
  }, [client, visible, worktreeId])

  const iconColor = colors.textSecondary
  const hasScreens = Boolean(listed && (listed.phone || listed.macApps.length > 0))
  return (
    <BottomDrawer
      visible={visible}
      onClose={onClose}
      onAfterClose={() => {
        const run = afterCloseRef.current
        afterCloseRef.current = null
        run?.()
      }}
      dragContentToDismiss
    >
      <SheetHeader title={t('shark.testScreen.menu', 'Test Screen')} onClose={onClose} />
      <ListGroup separatorInset={LIST_LEADING_INSET}>
        {canOpenWeb ? (
          <ListRow
            key="web"
            title={t('shark.testScreen.web', 'Web')}
            leading={<Globe size={16} color={iconColor} />}
            navigates
            onPress={() => closeThen(onOpenWeb)}
          />
        ) : null}
        {listed?.phone ? (
          <ListRow
            key="phone"
            title={t('shark.testScreen.phone', 'iPhone')}
            leading={<Smartphone size={16} color={iconColor} />}
            navigates
            onPress={() =>
              closeThen(() =>
                onOpenScreen({ id: 'phone', name: t('shark.testScreen.phone', 'iPhone') })
              )
            }
          />
        ) : null}
        {(listed?.macApps ?? []).map((app) => (
          <ListRow
            key={app.id}
            title={app.name}
            subtitle={t('shark.testScreen.macApp', 'Mac app')}
            leading={<AppWindow size={16} color={iconColor} />}
            navigates
            onPress={() => closeThen(() => onOpenScreen(app))}
          />
        ))}
      </ListGroup>
      {listed && !hasScreens ? (
        <Text style={styles.hint}>
          {t(
            'shark.testScreen.openOnComputer',
            'To test an iPhone or Mac app here, open it first in Shark on the computer (+ → Test Screen).'
          )}
        </Text>
      ) : null}
      {failed ? (
        <Text style={styles.hint}>
          {t(
            'shark.testScreen.updateComputer',
            'Update Shark on the computer to see its iPhone and Mac app screens here.'
          )}
        </Text>
      ) : null}
    </BottomDrawer>
  )
}

const styles = themedStyleSheet(() => ({
  hint: {
    color: colors.textSecondary,
    fontSize: typography.metaSize,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md
  }
}))
