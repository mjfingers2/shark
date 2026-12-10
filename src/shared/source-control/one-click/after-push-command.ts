// Shark: a command of the user's own that runs in the session's folder right after a one-click
// commit and push — rebuilding a site that ships the pushed work, for instance.

export type AfterPushCommandSettings = {
  /** Run in the session's folder after one-click commit and push; blank or missing = nothing runs. */
  sharkAfterPushCommand?: string
}

/** What the desktop spawns for a typed command line; null when nothing was typed. */
export function afterPushCommandArgv(
  command: string | undefined,
  platform: NodeJS.Platform
): readonly string[] | null {
  const trimmed = command?.trim() ?? ''
  if (trimmed === '') {
    return null
  }
  // The user types a command line, not a program and arguments, so a shell reads it.
  return platform === 'win32' ? ['cmd.exe', '/d', '/s', '/c', trimmed] : ['/bin/sh', '-lc', trimmed]
}
