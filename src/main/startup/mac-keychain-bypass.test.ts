import { describe, expect, it } from 'vitest'
import { bypassMacKeychain, type SwitchCommandLine } from './mac-keychain-bypass'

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

describe('bypassMacKeychain', () => {
  it('turns on the mock keychain on macOS so no keychain prompt can block startup', () => {
    const commandLine = makeCommandLine()
    expect(bypassMacKeychain(commandLine, 'darwin')).toBe(true)
    expect(commandLine.switches).toEqual(['use-mock-keychain'])
  })

  it('does not add the switch twice when Shark was launched with it', () => {
    const commandLine = makeCommandLine(['use-mock-keychain'])
    expect(bypassMacKeychain(commandLine, 'darwin')).toBe(false)
    expect(commandLine.switches).toEqual(['use-mock-keychain'])
  })

  it('leaves Windows and Linux alone', () => {
    for (const platform of ['win32', 'linux', '']) {
      const commandLine = makeCommandLine()
      expect(bypassMacKeychain(commandLine, platform)).toBe(false)
      expect(commandLine.switches).toEqual([])
    }
  })
})
