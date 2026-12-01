import { describe, expect, it } from 'vitest'

import { gptSwitchChoices } from './gpt-model-switch'

describe('gptSwitchChoices', () => {
  it('offers a Claude chat the GPT models, GPT-6 Astra first', () => {
    const choices = gptSwitchChoices('claude')
    expect(choices[0]).toEqual({ id: 'gpt-6-astra', label: 'GPT-6 Astra' })
    expect(choices.map((choice) => choice.id)).toContain('gpt-5.6-sol')
    expect(choices.every((choice) => choice.id.startsWith('gpt-'))).toBe(true)
  })

  it('offers a Gemini chat the same GPT models', () => {
    expect(gptSwitchChoices('antigravity')).toEqual(gptSwitchChoices('claude'))
  })

  it('offers nothing inside a Codex chat, whose own list already has them', () => {
    expect(gptSwitchChoices('codex')).toEqual([])
  })
})
