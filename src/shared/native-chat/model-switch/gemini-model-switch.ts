// Why (Shark): when the Claude plan runs low, the chat's model menu offers the account's Gemini
// models; picking one continues the conversation in a Gemini (Antigravity) chat.

/** The agent whose chat runs Gemini models on this host's own sign-in. */
export const GEMINI_SWITCH_AGENT = 'antigravity'

/** `available` is false for a model the account does not list; agy refuses it ("Unknown model ID"). */
export type GeminiSwitchChoice = { id: string; label: string; available: boolean }

/** Shown after the account's own list; locked until the account lists them itself. */
const ALWAYS_SHOWN_GEMINI: readonly { id: string; label: string }[] = [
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
  const add = (id: string, label: string, available: boolean): void => {
    if (!/^gemini-/i.test(id) || seen.has(id)) {
      return
    }
    seen.add(id)
    choices.push({ id, label: label.trim() || id, available })
  }
  for (const { id, label } of models ?? []) {
    add(id, label, true)
  }
  // Shark: the user wants Carbon in the menu always, even when `agy models` leaves it out.
  for (const { id, label } of ALWAYS_SHOWN_GEMINI) {
    add(id, label, false)
  }
  return choices
}
