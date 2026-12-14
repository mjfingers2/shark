import { app } from 'electron'
import { cpSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  ORCA_PROFILE_DIR,
  planSharkProfile,
  SHARK_PROFILE_DIR
} from '../../shared/app-identity/shark-profile-path'

/**
 * Shark: a packaged launch keeps its own data folder. Sharing Orca's meant Electron's
 * single-instance lock was shared too, so Shark could not start while Orca was running.
 * The first launch after the change carries the old folder over, so nothing is lost.
 */
export function configureSharkUserDataPath(): void {
  const appDataDir = app.getPath('appData')
  const plan = planSharkProfile({
    appDataDir,
    sharkProfileExists: existsSync(join(appDataDir, SHARK_PROFILE_DIR)),
    orcaProfileExists: existsSync(join(appDataDir, ORCA_PROFILE_DIR))
  })
  if (plan.copyFrom) {
    try {
      // Why: a copy, not a move, so an Orca the user also has keeps its own profile. Sync because
      // nothing may read the profile before it is in place, and this runs once per install.
      cpSync(plan.copyFrom, plan.userDataPath, { recursive: true })
    } catch (error) {
      console.warn('[shark-profile] could not carry the old profile over:', error)
    }
  }
  app.setPath('userData', plan.userDataPath)
}
