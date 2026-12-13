import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { colors, radii, spacing, typography } from '../theme/mobile-theme'
import { themedStyleSheet } from '../theme/themed-styles'
import {
  usageBarFraction,
  usagePercentText,
  usagePoolLabelKey,
  usageProviderName,
  usageResetText
} from '../../../src/shared/usage/usage-labels'
import type { UsagePool, UsageProvider } from '../../../src/shared/usage/usage-summary'

/**
 * Shark: the plans the Usage tab's Claude and Codex cards do not cover — Gemini, Antigravity,
 * Cursor and the rest — read from the computer the tab is already showing.
 */
export function MobileUsageProviderSections({
  read,
  refreshToken,
  hide,
  now
}: {
  /** Asks the computer for its plans; null while there is no computer to ask. */
  read: (() => Promise<readonly UsageProvider[]>) | null
  /** Changes when the tab refreshes, so these numbers follow the cards above. */
  refreshToken: number
  /** Providers the cards above already show. */
  hide: readonly UsageProvider['id'][]
  /** The tab's minute clock; reading the real time while drawing would be impure. */
  now: number
}) {
  const t = useMobileTranslation()
  const [providers, setProviders] = useState<UsageProvider[]>([])

  const load = useCallback(() => {
    if (!read) {
      setProviders([])
      return
    }
    read()
      .then((all) => setProviders(all.filter((one) => !hide.includes(one.id))))
      // Why: usage is an extra here; a failure must not disturb the cards above.
      .catch(() => setProviders([]))
  }, [read, hide, refreshToken])

  useEffect(load, [load])

  if (providers.length === 0) {
    return null
  }
  return (
    <View style={styles.root}>
      {providers.map((provider) => (
        <View key={provider.id} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle}>{usageProviderName(provider.id)}</Text>
            {provider.planType ? (
              <Text style={styles.cardPlan}>{provider.planType}</Text>
            ) : null}
          </View>
          {provider.pools.map((pool) => (
            <UsagePoolRow
              key={`${pool.kind}-${pool.name ?? ''}`}
              pool={pool}
              label={t}
              now={now}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

function UsagePoolRow({
  pool,
  label,
  now
}: {
  pool: UsagePool
  label: (key: string, fallback: string, values?: Record<string, string>) => string
  now: number
}) {
  const named = usagePoolLabelKey(pool)
  const reset = usageResetText(pool, now)
  const fraction = usageBarFraction(pool)
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <Text style={styles.rowLabel} numberOfLines={1}>
          {named ? label(named.key, named.fallback) : (pool.name ?? '')}
        </Text>
        <Text style={styles.rowPercent}>{usagePercentText(pool)}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { flex: fraction }]} />
        <View style={{ flex: 1 - fraction }} />
      </View>
      {reset ? (
        <Text style={styles.rowReset}>
          {label('usage.resetsIn', 'Resets in {{when}}', { when: reset })}
        </Text>
      ) : null}
    </View>
  )
}

const styles = themedStyleSheet(() => ({
  root: { gap: spacing.sm },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.surface,
    backgroundColor: colors.bgPanel
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, color: colors.textPrimary, fontSize: typography.bodySize, fontWeight: '600' },
  cardPlan: { color: colors.textSecondary, fontSize: typography.metaSize },
  row: { gap: spacing.xs, paddingTop: spacing.xs },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowLabel: { flex: 1, color: colors.textPrimary, fontSize: typography.metaSize },
  rowPercent: { color: colors.textSecondary, fontSize: typography.metaSize },
  track: {
    flexDirection: 'row',
    height: 6,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: colors.borderSubtle
  },
  fill: { backgroundColor: colors.textPrimary },
  rowReset: { color: colors.textSecondary, fontSize: typography.metaSize }
}))
