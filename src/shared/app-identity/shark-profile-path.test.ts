import { describe, expect, it } from 'vitest'
import { planSharkProfile } from './shark-profile-path'

const APP_DATA = '/home/me/Library/Application Support'

describe('planSharkProfile', () => {
  it('keeps Shark out of Orca’s folder, so one running app cannot block the other', () => {
    const plan = planSharkProfile({
      appDataDir: APP_DATA,
      sharkProfileExists: true,
      orcaProfileExists: true
    })
    expect(plan.userDataPath).toBe(`${APP_DATA}/Shark`)
    expect(plan.copyFrom).toBeNull()
  })

  it('carries the old folder over on the first launch after the change', () => {
    const plan = planSharkProfile({
      appDataDir: APP_DATA,
      sharkProfileExists: false,
      orcaProfileExists: true
    })
    expect(plan.copyFrom).toBe(`${APP_DATA}/orca`)
  })

  it('carries nothing for someone installing Shark for the first time', () => {
    const plan = planSharkProfile({
      appDataDir: APP_DATA,
      sharkProfileExists: false,
      orcaProfileExists: false
    })
    expect(plan.userDataPath).toBe(`${APP_DATA}/Shark`)
    expect(plan.copyFrom).toBeNull()
  })

  it('never copies again once Shark has its own folder', () => {
    const plan = planSharkProfile({
      appDataDir: APP_DATA,
      sharkProfileExists: true,
      orcaProfileExists: false
    })
    expect(plan.copyFrom).toBeNull()
  })
})
