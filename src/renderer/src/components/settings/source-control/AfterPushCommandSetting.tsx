import type { GlobalSettings } from '../../../../../shared/global-settings-types'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Input } from '../../ui/input'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { matchesSettingsSearch, type SettingsSearchEntry } from '../search/settings-search'

const AFTER_PUSH_COMMAND_KEYWORDS = ['after push', 'commit and push', 'deploy', 'rebuild', 'hook']

export function getAfterPushCommandSearchEntry(t: Translate = translate): SettingsSearchEntry {
  return {
    title: t('shark.afterPush.title', 'Run a command after commit and push'),
    description: t(
      'shark.afterPush.description',
      'Runs in the session’s folder once one-click commit and push finishes — for example a command that rebuilds the site that ships this work. Leave it empty to run nothing.'
    ),
    keywords: AFTER_PUSH_COMMAND_KEYWORDS
  }
}

export function AfterPushCommandSetting({
  settings,
  updateSettings
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
}): React.JSX.Element | null {
  const t = useTranslate()
  const searchQuery = useAppStore((s) => s.settingsSearchQuery)
  const entry = getAfterPushCommandSearchEntry(t)
  if (!matchesSettingsSearch(searchQuery, [entry])) {
    return null
  }
  return (
    <SearchableSetting {...entry} className="max-w-none">
      <SettingsRow
        label={entry.title}
        description={entry.description}
        alignTop
        control={
          <Input
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            value={settings.sharkAfterPushCommand ?? ''}
            onChange={(event) => void updateSettings({ sharkAfterPushCommand: event.target.value })}
            placeholder={t('shark.afterPush.placeholder', 'e.g. npm run build:site')}
            variant="code"
            className="h-8 w-72"
          />
        }
      />
    </SearchableSetting>
  )
}
