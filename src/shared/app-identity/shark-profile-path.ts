import { join } from 'node:path'

// Shark: Orca and Shark are the same program underneath, so a packaged Shark used to write to
// Orca's own data folder. Electron's single-instance lock is per data folder, so with Orca
// running, launching Shark only woke Orca up and quit. Shark keeps its own folder instead, and
// carries the old one over once so nothing a Shark user had is lost.

/** The folder Orca uses, which packaged Shark used to share. */
export const ORCA_PROFILE_DIR = 'orca'
/** Shark's own folder from now on. */
export const SHARK_PROFILE_DIR = 'Shark'

export type SharkProfilePlan = {
  /** Where this launch should keep its data. */
  userDataPath: string
  /** The folder to copy over first, or null when there is nothing to carry. */
  copyFrom: string | null
}

/**
 * Decides this launch's data folder. Takes what exists rather than looking at disk, so the
 * decision can be checked without one.
 */
export function planSharkProfile(args: {
  appDataDir: string
  sharkProfileExists: boolean
  orcaProfileExists: boolean
}): SharkProfilePlan {
  const userDataPath = join(args.appDataDir, SHARK_PROFILE_DIR)
  // Why: only the very first launch carries the old folder; later ones must not overwrite Shark's.
  const copyFrom =
    !args.sharkProfileExists && args.orcaProfileExists
      ? join(args.appDataDir, ORCA_PROFILE_DIR)
      : null
  return { userDataPath, copyFrom }
}
