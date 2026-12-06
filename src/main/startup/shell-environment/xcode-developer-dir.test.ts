import { describe, expect, it } from 'vitest'
import { pickXcodeDeveloperDir } from './xcode-developer-dir'

const XCODE_DIR = '/Applications/Xcode.app/Contents/Developer'
const BETA_DIR = '/Applications/Xcode-beta.app/Contents/Developer'

describe('pickXcodeDeveloperDir', () => {
  it('uses Xcode.app when xcode-select points at the Command Line Tools', () => {
    expect(
      pickXcodeDeveloperDir({
        platform: 'darwin',
        envDeveloperDir: undefined,
        selectedDir: '/Library/Developer/CommandLineTools',
        existingDirs: new Set([XCODE_DIR, BETA_DIR])
      })
    ).toBe(XCODE_DIR)
  })

  it('falls back to Xcode-beta when only the beta is installed and nothing is selected', () => {
    expect(
      pickXcodeDeveloperDir({
        platform: 'darwin',
        envDeveloperDir: undefined,
        selectedDir: null,
        existingDirs: new Set([BETA_DIR])
      })
    ).toBe(BETA_DIR)
  })

  it('leaves an existing choice alone', () => {
    const base = { platform: 'darwin' as const, existingDirs: new Set([XCODE_DIR]) }
    expect(
      pickXcodeDeveloperDir({ ...base, envDeveloperDir: '/custom', selectedDir: null })
    ).toBeNull()
    expect(
      pickXcodeDeveloperDir({ ...base, envDeveloperDir: undefined, selectedDir: BETA_DIR })
    ).toBeNull()
  })

  it('does nothing without Xcode or off macOS', () => {
    expect(
      pickXcodeDeveloperDir({
        platform: 'darwin',
        envDeveloperDir: undefined,
        selectedDir: '/Library/Developer/CommandLineTools',
        existingDirs: new Set()
      })
    ).toBeNull()
    expect(
      pickXcodeDeveloperDir({
        platform: 'linux',
        envDeveloperDir: undefined,
        selectedDir: null,
        existingDirs: new Set([XCODE_DIR])
      })
    ).toBeNull()
  })
})
