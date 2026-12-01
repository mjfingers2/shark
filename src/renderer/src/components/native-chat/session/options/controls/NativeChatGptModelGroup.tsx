import { useContext } from 'react'
import { CommandGroup, CommandItem } from '@/components/ui/command'
import { useTranslate } from '@/i18n/use-translate'
import {
  GPT_SWITCH_AGENT,
  gptSwitchChoices
} from '../../../../../../../shared/native-chat/model-switch/gpt-model-switch'
import { NativeChatSessionOptionChoiceBody } from './NativeChatSessionOptionChoiceBody'
import { NativeChatModelSwitchContext } from './native-chat-model-switch-context'

/** Shark: the GPT models under a chat's own models; a pick continues in a new Codex chat. */
export function NativeChatGptModelGroup(): React.JSX.Element | null {
  const t = useTranslate()
  const modelSwitch = useContext(NativeChatModelSwitchContext)
  if (!modelSwitch) {
    return null
  }
  const choices = gptSwitchChoices(modelSwitch.agent)
  if (choices.length === 0) {
    return null
  }
  const description = t(
    'components.native-chat.composer.gptSwitchDescription',
    'Continues this chat in a new GPT chat'
  )
  return (
    <CommandGroup heading={t('components.native-chat.composer.gptModels', 'GPT')}>
      {choices.map((choice) => (
        <CommandItem
          key={`gpt:${choice.id}`}
          value={`gpt:${choice.id}`}
          keywords={[choice.label, 'gpt', 'codex']}
          selection="palette"
          disabled={!modelSwitch.available}
          onSelect={() => modelSwitch.switchTo(GPT_SWITCH_AGENT, choice.id)}
        >
          <NativeChatSessionOptionChoiceBody label={choice.label} description={description} />
        </CommandItem>
      ))}
    </CommandGroup>
  )
}
