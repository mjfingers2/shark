import { useContext, useEffect, useState } from 'react'
import { CommandGroup, CommandItem } from '@/components/ui/command'
import { useTranslate } from '@/i18n/use-translate'
import {
  GEMINI_SWITCH_AGENT,
  geminiSwitchChoices
} from '../../../../../../../shared/native-chat/model-switch/gemini-model-switch'
import { NativeChatSessionOptionChoiceBody } from './NativeChatSessionOptionChoiceBody'
import {
  NativeChatModelSwitchContext,
  type NativeChatModelSwitch
} from './native-chat-model-switch-context'

type AccountModel = { id: string; label: string }

/** This Mac's signed-in Antigravity models; none on other hosts or before agy answers. */
function useLocalAntigravityModels(isLocal: boolean): AccountModel[] | null {
  const [models, setModels] = useState<AccountModel[] | null>(null)
  useEffect(() => {
    const list = window.api?.preflight?.antigravityModels
    if (!isLocal || !list) {
      return
    }
    let stale = false
    list()
      .then((answer) => {
        if (!stale) {
          setModels(answer)
        }
      })
      .catch(() => {})
    return () => {
      stale = true
    }
  }, [isLocal])
  return models
}

/** Shark: the account's Gemini models under a chat's own models; a pick continues in a Gemini chat. */
export function NativeChatGeminiModelGroup(): React.JSX.Element | null {
  const modelSwitch = useContext(NativeChatModelSwitchContext)
  if (!modelSwitch || modelSwitch.agent === GEMINI_SWITCH_AGENT) {
    return null
  }
  return <GeminiModelChoices modelSwitch={modelSwitch} />
}

function GeminiModelChoices({
  modelSwitch
}: {
  modelSwitch: NativeChatModelSwitch
}): React.JSX.Element | null {
  const t = useTranslate()
  const isLocal = modelSwitch.target.kind === 'local'
  const models = useLocalAntigravityModels(isLocal)
  // Gemini chats run on this Mac's agy, so another host gets no Gemini rows (Carbon included).
  const choices = isLocal ? geminiSwitchChoices(modelSwitch.agent, models) : []
  if (choices.length === 0) {
    return null
  }
  const description = t(
    'components.native-chat.composer.geminiSwitchDescription',
    'Continues this chat in a new Gemini chat'
  )
  const lockedDescription = t(
    'components.native-chat.composer.geminiNotOnAccount',
    "Google doesn't offer this model on your account yet"
  )
  return (
    <CommandGroup heading={t('components.native-chat.composer.geminiModels', 'Gemini')}>
      {choices.map((choice) => (
        <CommandItem
          key={`gemini:${choice.id}`}
          value={`gemini:${choice.id}`}
          keywords={[choice.label, 'gemini']}
          selection="palette"
          disabled={!modelSwitch.available || !choice.available}
          onSelect={() => modelSwitch.switchTo(GEMINI_SWITCH_AGENT, choice.id)}
        >
          <NativeChatSessionOptionChoiceBody
            label={choice.label}
            description={choice.available ? description : lockedDescription}
          />
        </CommandItem>
      ))}
    </CommandGroup>
  )
}
