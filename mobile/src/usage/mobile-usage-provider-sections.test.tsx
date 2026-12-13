import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'

// Shark: the Usage tab's extra plans. These check it asks the computer once, leaves out the two
// the cards above already show, and stays silent when there is nothing to add.

vi.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: (value: unknown) => value, hairlineWidth: 1 }
}))
vi.mock('../i18n/use-mobile-translation', () => ({
  useMobileTranslation: () => (_key: string, fallback: string) => fallback
}))

import { MobileUsageProviderSections } from './MobileUsageProviderSections'
import type { UsageProvider } from '../../../src/shared/usage/usage-summary'

const reads: { calls: number; providers: UsageProvider[]; fail: boolean } = {
  calls: 0,
  providers: [],
  fail: false
}

function read(): Promise<readonly UsageProvider[]> {
  reads.calls += 1
  return reads.fail ? Promise.reject(new Error('no')) : Promise.resolve(reads.providers)
}

function pool(usedPercent: number) {
  return { kind: '5h' as const, usedPercent, resetsAt: null, resetDescription: null }
}

async function render(): Promise<ReactTestRenderer> {
  let tree: ReactTestRenderer | null = null
  await act(async () => {
    tree = create(
      createElement(MobileUsageProviderSections, {
        read,
        refreshToken: 0,
        hide: ['claude', 'codex'],
        now: 1_700_000_000_000
      })
    )
  })
  if (!tree) {
    throw new Error('render produced no tree')
  }
  return tree
}

function texts(tree: ReactTestRenderer): string[] {
  return tree.root
    .findAll((node) => node.type === 'Text')
    .flatMap((node) => (Array.isArray(node.props.children) ? node.props.children : [node.props.children]))
    .filter((child): child is string => typeof child === 'string')
}

describe('MobileUsageProviderSections', () => {
  it('shows a plan the cards above do not cover', async () => {
    reads.calls = 0
    reads.fail = false
    reads.providers = [{ id: 'gemini', planType: 'pro', pools: [pool(42)] }]
    const tree = await render()
    expect(reads.calls).toBe(1)
    expect(texts(tree)).toContain('Gemini')
    expect(texts(tree)).toContain('42%')
  })

  it('leaves out Claude and Codex, which the cards above already show', async () => {
    reads.fail = false
    reads.providers = [
      { id: 'claude', planType: null, pools: [pool(10)] },
      { id: 'codex', planType: null, pools: [pool(20)] }
    ]
    const tree = await render()
    expect(texts(tree)).toEqual([])
  })

  it('stays out of the way when the computer cannot answer', async () => {
    reads.fail = true
    reads.providers = [{ id: 'gemini', planType: null, pools: [pool(42)] }]
    const tree = await render()
    expect(texts(tree)).toEqual([])
  })
})
