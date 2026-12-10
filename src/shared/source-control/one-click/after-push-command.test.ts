import { describe, expect, it } from 'vitest'
import { afterPushCommandArgv } from './after-push-command'

describe('afterPushCommandArgv', () => {
  it('hands a typed command line to a login shell', () => {
    expect(afterPushCommandArgv('npm run build:launcher', 'darwin')).toEqual([
      '/bin/sh',
      '-lc',
      'npm run build:launcher'
    ])
  })

  it('uses the Windows shell there', () => {
    expect(afterPushCommandArgv('npm run build', 'win32')).toEqual([
      'cmd.exe',
      '/d',
      '/s',
      '/c',
      'npm run build'
    ])
  })

  it('runs nothing when the setting is blank or unset', () => {
    expect(afterPushCommandArgv('   ', 'darwin')).toBeNull()
    expect(afterPushCommandArgv(undefined, 'darwin')).toBeNull()
  })
})
