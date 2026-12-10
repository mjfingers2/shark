import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { CheckCircle2, ListTodo, PencilLine } from 'lucide-react-native'
import { BottomDrawer } from '../../components/bottom-drawer/BottomDrawer'
import { LIST_LEADING_INSET, ListGroup, ListRow } from '../../components/list/ListGroup'
import { SheetHeader } from '../../components/nav-bar/SheetHeader'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import { colors, spacing, typography } from '../../theme/mobile-theme'
import { themedStyleSheet } from '../../theme/themed-styles'
import { useMobileColorScheme } from '../../theme/use-mobile-color-scheme'
import type { UnvalidatedRpcRequestPort } from '../../transport/rpc/unvalidated-rpc-request-port'
import type { ResumeCard } from '../../../../src/shared/resume-card/resume-card'
import { resumeCardRead } from './mobile-resume-card-operations'

// Shark: "where was I?" on the phone — last commit, unfinished work, next TODO item.

const READ_TIMEOUT_MS = 20_000

export function MobileResumeCardSheet({
  visible,
  client,
  worktreeId,
  onClose
}: {
  visible: boolean
  client: UnvalidatedRpcRequestPort | null
  worktreeId: string
  onClose: () => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const [card, setCard] = useState<ResumeCard | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!visible || !client) {
      return
    }
    let cancelled = false
    setFailed(false)
    resumeCardRead
      .request(client, { worktree: `id:${worktreeId}` }, { timeoutMs: READ_TIMEOUT_MS })
      .then((reply) => resumeCardRead.interpret(reply))
      .then(
        (result) => {
          if (!cancelled) {
            setCard(result.card)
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

  const changed = card?.status.changedFiles ?? 0
  return (
    <BottomDrawer visible={visible} onClose={onClose} dragContentToDismiss>
      <SheetHeader title={t('shark.resume.title', 'Where you left off')} onClose={onClose} />
      <ListGroup separatorInset={LIST_LEADING_INSET}>
        <ListRow
          key="last"
          title={
            card?.status.lastCommitSubject
              ? t('shark.resume.lastCommit', 'Last done: {{subject}}', {
                  subject: card.status.lastCommitSubject
                })
              : t('shark.resume.noCommit', 'Nothing committed here yet.')
          }
          leading={<CheckCircle2 size={16} color={colors.textSecondary} />}
        />
        <ListRow
          key="unfinished"
          title={
            changed > 0
              ? t('shark.resume.unfinished', '{{count}} files changed and not committed.', {
                  count: changed
                })
              : t('shark.resume.clean', 'Nothing unfinished — everything is committed.')
          }
          leading={<PencilLine size={16} color={colors.textSecondary} />}
        />
        <ListRow
          key="todo"
          title={
            card?.nextTodo
              ? t('shark.resume.nextTodo', 'Next in TODO.md: {{item}}', { item: card.nextTodo })
              : t('shark.resume.noTodo', 'No unticked item in TODO.md.')
          }
          leading={<ListTodo size={16} color={colors.textSecondary} />}
        />
      </ListGroup>
      {failed ? (
        <Text style={styles.hint}>
          {t('shark.resume.updateComputer', 'Update Shark on the computer to see this here.')}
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
