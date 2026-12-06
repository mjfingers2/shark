import { access, readlink } from 'node:fs/promises'

// `xcode-select -p` reads this link; reading it directly avoids a startup subprocess.
const XCODE_SELECT_LINK = '/var/db/xcode_select_link'
const COMMAND_LINE_TOOLS_DIR = '/Library/Developer/CommandLineTools'
const XCODE_APP_DEVELOPER_DIRS = [
  '/Applications/Xcode.app/Contents/Developer',
  '/Applications/Xcode-beta.app/Contents/Developer'
]

export type XcodeDeveloperDirInput = {
  platform: NodeJS.Platform
  envDeveloperDir: string | undefined
  /** Where xcode-select points, or null when it was never set. */
  selectedDir: string | null
  existingDirs: ReadonlySet<string>
}

/** Picks an Xcode.app DEVELOPER_DIR when xcode-select still points at the Command Line Tools:
 *  those have no simctl, so the iOS simulator tab cannot start even with Xcode installed. */
export function pickXcodeDeveloperDir(input: XcodeDeveloperDirInput): string | null {
  if (input.platform !== 'darwin' || input.envDeveloperDir) {
    return null
  }
  if (input.selectedDir && !input.selectedDir.startsWith(COMMAND_LINE_TOOLS_DIR)) {
    return null
  }
  return XCODE_APP_DEVELOPER_DIRS.find((dir) => input.existingDirs.has(dir)) ?? null
}

async function readSelectedDir(): Promise<string | null> {
  try {
    return await readlink(XCODE_SELECT_LINK)
  } catch {
    return null
  }
}

async function findExistingDirs(): Promise<Set<string>> {
  const found = await Promise.all(
    XCODE_APP_DEVELOPER_DIRS.map((dir) =>
      access(dir).then(
        () => dir,
        () => null
      )
    )
  )
  return new Set(found.filter((dir): dir is string => dir !== null))
}

/** Runs off the startup path: the simulator tab only needs it once a user opens one. */
export async function applyXcodeDeveloperDirFallback(): Promise<void> {
  if (process.platform !== 'darwin' || process.env.DEVELOPER_DIR) {
    return
  }
  const [selectedDir, existingDirs] = await Promise.all([readSelectedDir(), findExistingDirs()])
  const developerDir = pickXcodeDeveloperDir({
    platform: process.platform,
    envDeveloperDir: process.env.DEVELOPER_DIR,
    selectedDir,
    existingDirs
  })
  if (developerDir) {
    process.env.DEVELOPER_DIR = developerDir
  }
}
