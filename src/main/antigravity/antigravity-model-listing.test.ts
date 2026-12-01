import { describe, expect, it } from 'vitest'

import { parseAgyModelList } from './antigravity-model-listing'

describe('parseAgyModelList', () => {
  it('reads the id and label of every model row agy prints', () => {
    const stdout = [
      'Fetching available models...',
      'gemini-4-carbon-high\tGemini 4 Carbon (High)',
      'gemini-4-neon-low\tGemini 4 Neon (Low)',
      'claude-opus-5-5-high\tClaude Opus 5.5 (High)',
      ''
    ].join('\n')
    expect(parseAgyModelList(stdout)).toEqual([
      { id: 'gemini-4-carbon-high', label: 'Gemini 4 Carbon (High)' },
      { id: 'gemini-4-neon-low', label: 'Gemini 4 Neon (Low)' },
      { id: 'claude-opus-5-5-high', label: 'Claude Opus 5.5 (High)' }
    ])
  })

  it('handles Windows line endings and a blank label', () => {
    expect(parseAgyModelList('gemini-3.8-flash-low\t \r\n')).toEqual([
      { id: 'gemini-3.8-flash-low', label: 'gemini-3.8-flash-low' }
    ])
  })

  it('ignores error text, repeated rows and rows without a label column', () => {
    const stdout = [
      'Error: not signed in',
      'gemini-4-argon-low',
      'gemini-4-argon-low\tGemini 4 Argon (Low)',
      'gemini-4-argon-low\tGemini 4 Argon (Low)'
    ].join('\n')
    expect(parseAgyModelList(stdout)).toEqual([
      { id: 'gemini-4-argon-low', label: 'Gemini 4 Argon (Low)' }
    ])
  })
})
