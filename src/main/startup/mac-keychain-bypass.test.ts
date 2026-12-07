import { describe, expect, it } from 'vitest'
import {
  MAC_KEYCHAIN_BYPASS_REASON,
  bypassMacKeychain,
  type SwitchCommandLine
} from './mac-keychain-bypass'

function makeCommandLine(initial: string[] = []): SwitchCommandLine & { switches: string[] } {
  const switches = [...initial]
  return {
    switches,
    hasSwitch: (name) => switches.includes(name),
    appendSwitch: (name) => {
      switches.push(name)
    }
  }
}

function makeWithhold(): { reasons: string[]; withhold: (reason: string) => void } {
  const reasons: string[] = []
  return { reasons, withhold: (reason) => reasons.push(reason) }
}

describe('bypassMacKeychain', () => {
  it('on macOS withholds safeStorage so no keychain prompt can freeze startup', () => {
    const commandLine = makeCommandLine()
    const { reasons, withhold } = makeWithhold()
    expect(bypassMacKeychain(commandLine, 'darwin', withhold)).toBe(true)
    expect(reasons).toEqual([MAC_KEYCHAIN_BYPASS_REASON])
    expect(commandLine.switches).toEqual(['use-mock-keychain'])
  })

  it('still withholds when Shark was launched with --use-mock-keychain, without adding it twice', () => {
    const commandLine = makeCommandLine(['use-mock-keychain'])
    const { reasons, withhold } = makeWithhold()
    expect(bypassMacKeychain(commandLine, 'darwin', withhold)).toBe(true)
    expect(reasons).toHaveLength(1)
    expect(commandLine.switches).toEqual(['use-mock-keychain'])
  })

  it('leaves Windows and Linux alone', () => {
    for (const platform of ['win32', 'linux', '']) {
      const commandLine = makeCommandLine()
      const { reasons, withhold } = makeWithhold()
      expect(bypassMacKeychain(commandLine, platform, withhold)).toBe(false)
      expect(reasons).toEqual([])
      expect(commandLine.switches).toEqual([])
    }
  })
})
