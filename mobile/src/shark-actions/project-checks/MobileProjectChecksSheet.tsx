import { Text } from 'react-native'
import { Check, CircleDashed, Loader, Minus, X } from 'lucide-react-native'
import { BottomDrawer } from '../../components/bottom-drawer/BottomDrawer'
import { LIST_LEADING_INSET, ListGroup, ListRow } from '../../components/list/ListGroup'
import { SheetHeader } from '../../components/nav-bar/SheetHeader'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import { colors, spacing, typography } from '../../theme/mobile-theme'
import { themedStyleSheet } from '../../theme/themed-styles'
import { useMobileColorScheme } from '../../theme/use-mobile-color-scheme'
import { tailProjectCheckOutput } from '../../../../src/shared/project-checks/project-check-plan'
import type { ProjectCheckRow } from '../../../../src/shared/project-checks/project-check-progress'
import type { MobileProjectChecks } from './use-mobile-project-checks'

// Shark: the check rows on the phone — ✓ or ✗ per check, with the failing output underneath.

function rowIcon(state: ProjectCheckRow['state']) {
  if (state === 'running') {
    return <Loader size={16} color={colors.statusGreen} />
  }
  if (state === 'passed') {
    return <Check size={16} color={colors.statusGreen} />
  }
  if (state === 'failed') {
    return <X size={16} color={colors.statusRed} />
  }
  if (state === 'skipped' || state === 'canceled') {
    return <Minus size={16} color={colors.textSecondary} />
  }
  return <CircleDashed size={16} color={colors.textSecondary} />
}

export function MobileProjectChecksSheet({
  visible,
  checks,
  onClose
}: {
  visible: boolean
  checks: MobileProjectChecks
  onClose: () => void
}) {
  useMobileColorScheme()
  const t = useMobileTranslation()
  const stateLabel: Record<ProjectCheckRow['state'], string> = {
    waiting: t('shark.checks.state.waiting', 'Waiting'),
    running: t('shark.checks.state.running', 'Running…'),
    passed: t('shark.checks.state.passed', 'Passed'),
    failed: t('shark.checks.state.failed', 'Failed'),
    skipped: t('shark.checks.state.skipped', 'Skipped'),
    canceled: t('shark.checks.state.canceled', 'Stopped')
  }
  const failed = checks.rows.find((row) => row.state === 'failed')
  return (
    <BottomDrawer visible={visible} onClose={onClose} dragContentToDismiss>
      <SheetHeader title={t('shark.checks.title', 'Checks')} onClose={onClose} />
      <ListGroup separatorInset={LIST_LEADING_INSET}>
        {checks.rows.map((row) => (
          <ListRow
            key={row.id}
            title={row.command.join(' ')}
            value={stateLabel[row.state]}
            leading={rowIcon(row.state)}
          />
        ))}
      </ListGroup>
      {checks.rows.length === 0 ? (
        <Text style={styles.hint}>
          {checks.running
            ? t('shark.checks.loading', 'Asking the computer what this project can check…')
            : t('shark.checks.empty', 'Run them to see typecheck, lint, test and build here.')}
        </Text>
      ) : null}
      {failed?.output ? (
        <Text style={styles.output}>{tailProjectCheckOutput(failed.output, 20)}</Text>
      ) : null}
      {checks.error ? <Text style={styles.hint}>{checks.error}</Text> : null}
    </BottomDrawer>
  )
}

const styles = themedStyleSheet(() => ({
  hint: {
    color: colors.textSecondary,
    fontSize: typography.metaSize,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md
  },
  output: {
    color: colors.textSecondary,
    fontFamily: typography.monoFamily,
    fontSize: typography.metaSize,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md
  }
}))
