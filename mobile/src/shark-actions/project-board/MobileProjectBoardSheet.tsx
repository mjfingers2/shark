import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { GitBranch } from 'lucide-react-native'
import { BottomDrawer } from '../../components/bottom-drawer/BottomDrawer'
import { LIST_LEADING_INSET, ListGroup, ListRow } from '../../components/list/ListGroup'
import { SheetHeader } from '../../components/nav-bar/SheetHeader'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import { colors, spacing, typography } from '../../theme/mobile-theme'
import { themedStyleSheet } from '../../theme/themed-styles'
import { useMobileColorScheme } from '../../theme/use-mobile-color-scheme'
import type { UnvalidatedRpcRequestPort } from '../../transport/rpc/unvalidated-rpc-request-port'
import {
  sortProjectBoardRows,
  type ProjectBoardRow
} from '../../../../src/shared/project-board/project-board-row'
import { projectBoardStatusRead } from './mobile-project-board-operations'

// Shark: every project on the computer in one list, unfinished work first.

const STATUS_TIMEOUT_MS = 30_000

export function MobileProjectBoardSheet({
  visible,
  client,
  onClose
}: {
  visible: boolean
  client: UnvalidatedRpcRequestPort | null
  onClose: () => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const [rows, setRows] = useState<readonly ProjectBoardRow[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!visible || !client) {
      return
    }
    let cancelled = false
    setFailed(false)
    projectBoardStatusRead
      .request(client, {}, { timeoutMs: STATUS_TIMEOUT_MS })
      .then((reply) => projectBoardStatusRead.interpret(reply))
      .then(
        (result) => {
          if (!cancelled) {
            setRows(sortProjectBoardRows(result.rows))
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
  }, [client, visible])

  const unfinished = (row: ProjectBoardRow): string | undefined => {
    if (row.changedFiles > 0) {
      return t('shark.board.changed', '{{count}} changed', { count: row.changedFiles })
    }
    return row.ahead > 0
      ? t('shark.board.ahead', '{{count}} to push', { count: row.ahead })
      : undefined
  }

  return (
    <BottomDrawer visible={visible} onClose={onClose} dragContentToDismiss>
      <SheetHeader title={t('shark.board.title', 'My projects')} onClose={onClose} />
      <ListGroup separatorInset={LIST_LEADING_INSET}>
        {(rows ?? []).map((row) => (
          <ListRow
            key={row.repoId}
            title={row.name}
            subtitle={row.lastCommitSubject ?? t('shark.board.noCommit', 'no commits yet')}
            value={unfinished(row)}
            detail={row.branch ?? t('shark.board.noBranch', 'no branch')}
            leading={<GitBranch size={16} color={colors.textSecondary} />}
          />
        ))}
      </ListGroup>
      {rows === null && !failed ? (
        <Text style={styles.hint}>{t('shark.board.loading', 'Reading every project…')}</Text>
      ) : null}
      {rows?.length === 0 ? (
        <Text style={styles.hint}>
          {t('shark.board.empty', 'No projects on this computer yet.')}
        </Text>
      ) : null}
      {failed ? (
        <Text style={styles.hint}>
          {t('shark.board.updateComputer', 'Update Shark on the computer to see the board here.')}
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
