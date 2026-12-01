// Why (Shark): a chat's model menu also offers the GPT models; picking one continues the
// conversation in a new Codex chat, the same way the Gemini rows do.

import { CODEX_SESSION_OPTION_CATALOG } from '../../agent-session/options/catalog-providers/agent-session-option-catalog-claude-codex'

/** The agent whose chat runs GPT models. */
export const GPT_SWITCH_AGENT = 'codex'

export type GptSwitchChoice = { id: string; label: string }

/** The GPT models another agent's chat can switch to, in the Codex catalog's order. */
export function gptSwitchChoices(currentAgent: string): GptSwitchChoice[] {
  if (currentAgent === GPT_SWITCH_AGENT) {
    return []
  }
  return CODEX_SESSION_OPTION_CATALOG.models.map(({ id, label }) => ({ id, label: label ?? id }))
}
