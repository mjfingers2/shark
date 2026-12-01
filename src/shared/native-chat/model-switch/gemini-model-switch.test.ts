import { describe, expect, it } from 'vitest'

import { geminiSwitchChoices } from './gemini-model-switch'

// The shape `agy models` lists for an account: Gemini models first, then other providers.
const ACCOUNT_MODELS = [
  { id: 'gemini-4-neon-high', label: 'Gemini 4 Neon (High)' },
  { id: 'gemini-4-carbon-medium', label: 'Gemini 4 Carbon (Medium)' },
  { id: 'gemini-4-carbon-high', label: 'Gemini 4 Carbon (High)' },
  { id: 'claude-opus-5-5-high', label: 'Claude Opus 5.5 (High)' },
  { id: 'gpt-oss-120b-medium', label: 'GPT-OSS 120B (Medium)' }
]

describe('geminiSwitchChoices', () => {
  it('offers a Claude chat every Gemini model the account lists, in its order', () => {
    expect(geminiSwitchChoices('claude', ACCOUNT_MODELS)).toEqual([
      { id: 'gemini-4-neon-high', label: 'Gemini 4 Neon (High)' },
      { id: 'gemini-4-carbon-medium', label: 'Gemini 4 Carbon (Medium)' },
      { id: 'gemini-4-carbon-high', label: 'Gemini 4 Carbon (High)' }
    ])
  })

  it('always offers Gemini 4 Carbon, even when the account lists only other Gemini models', () => {
    const hydrogenOnly = [{ id: 'gemini-4-hydrogen-high', label: 'Gemini 4 Hydrogen (High)' }]
    expect(geminiSwitchChoices('claude', hydrogenOnly).map((choice) => choice.id)).toEqual([
      'gemini-4-hydrogen-high',
      'gemini-4-carbon-high',
      'gemini-4-carbon-medium'
    ])
    // Before agy answers (or when it is missing) Carbon is still there.
    expect(geminiSwitchChoices('claude', null).map((choice) => choice.id)).toEqual([
      'gemini-4-carbon-high',
      'gemini-4-carbon-medium'
    ])
  })

  it('offers nothing inside an Antigravity chat, whose own list already has them', () => {
    expect(geminiSwitchChoices('antigravity', ACCOUNT_MODELS)).toEqual([])
  })

  it('skips repeats and blank labels', () => {
    expect(
      geminiSwitchChoices('codex', [
        { id: 'gemini-3.8-flash-low', label: '  ' },
        { id: 'gemini-3.8-flash-low', label: 'Gemini 3.8 Flash (Low)' }
      ])[0]
    ).toEqual({ id: 'gemini-3.8-flash-low', label: 'gemini-3.8-flash-low' })
  })
})
