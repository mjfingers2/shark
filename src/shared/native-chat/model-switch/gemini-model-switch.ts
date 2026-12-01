// Why (Shark): when the Claude plan runs low, the chat's model menu offers the account's Gemini
// models; picking one continues the conversation in a Gemini (Antigravity) chat.

/** The agent whose chat runs Gemini models on this host's own sign-in. */
export const GEMINI_SWITCH_AGENT = 'antigravity'

export type GeminiSwitchChoice = { id: string; label: string }

/** Offered after the account's own list, unless the account already listed them. */
const ALWAYS_OFFERED_GEMINI: readonly GeminiSwitchChoice[] = [
  { id: 'gemini-4-carbon-high', label: 'Gemini 4 Carbon (High)' },
  { id: 'gemini-4-carbon-medium', label: 'Gemini 4 Carbon (Medium)' }
]

/**
 * The Gemini models another agent's chat can switch to, in the order the account lists them.
 * An Antigravity chat already lists them in its own models, so it gets none here.
 */
export function geminiSwitchChoices(
  currentAgent: string,
  models: readonly { id: string; label: string }[] | null | undefined
): GeminiSwitchChoice[] {
  if (currentAgent === GEMINI_SWITCH_AGENT) {
    return []
  }
  const seen = new Set<string>()
  const choices: GeminiSwitchChoice[] = []
  // Shark: the user wants Carbon in the menu always, even when `agy models` leaves it out.
  for (const { id, label } of [...(models ?? []), ...ALWAYS_OFFERED_GEMINI]) {
    if (!/^gemini-/i.test(id) || seen.has(id)) {
      continue
    }
    seen.add(id)
    choices.push({ id, label: label.trim() || id })
  }
  return choices
}
