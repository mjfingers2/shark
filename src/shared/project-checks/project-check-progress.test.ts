import { describe, expect, it } from 'vitest'
import {
  applyProjectCheckResult,
  firstFailedProjectCheck,
  projectCheckRunState,
  startProjectCheckRows
} from './project-check-progress'
import type { ProjectCheck } from './project-check-plan'

const CHECKS: ProjectCheck[] = [
  { id: 'typecheck', script: 'typecheck', command: ['npm', 'run', 'typecheck'] },
  { id: 'test', script: 'test', command: ['npm', 'run', 'test'] },
  { id: 'build', script: 'build', command: ['npm', 'run', 'build'] }
]

describe('applyProjectCheckResult', () => {
  it('keeps going after a check passes', () => {
    const rows = applyProjectCheckResult(startProjectCheckRows(CHECKS), 'typecheck', {
      exitCode: 0,
      output: '',
      canceled: false
    })
    expect(rows.map((row) => row.state)).toEqual(['passed', 'waiting', 'waiting'])
    expect(projectCheckRunState(rows)).toBe('running')
  })

  it('skips the slower checks once one fails', () => {
    const rows = applyProjectCheckResult(startProjectCheckRows(CHECKS), 'typecheck', {
      exitCode: 2,
      output: 'error TS2322',
      canceled: false
    })
    expect(rows.map((row) => row.state)).toEqual(['failed', 'skipped', 'skipped'])
    expect(projectCheckRunState(rows)).toBe('failed')
    expect(firstFailedProjectCheck(rows)?.exitCode).toBe(2)
  })

  it('counts a killed check as canceled, not as a failure to fix', () => {
    const rows = applyProjectCheckResult(startProjectCheckRows(CHECKS), 'test', {
      exitCode: 1,
      output: '',
      canceled: true
    })
    expect(rows.map((row) => row.state)).toEqual(['skipped', 'canceled', 'skipped'])
    expect(projectCheckRunState(rows)).toBe('canceled')
    expect(firstFailedProjectCheck(rows)).toBeNull()
  })
})
