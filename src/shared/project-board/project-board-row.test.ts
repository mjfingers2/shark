import { describe, expect, it } from 'vitest'
import {
  countChangedFiles,
  parseAheadCount,
  parseLastCommit,
  sortProjectBoardRows,
  type ProjectBoardRow
} from './project-board-row'

function row(overrides: Partial<ProjectBoardRow>): ProjectBoardRow {
  return {
    repoId: 'r',
    name: 'project',
    path: '/p',
    branch: 'main',
    changedFiles: 0,
    ahead: 0,
    lastCommitSubject: null,
    lastCommitAt: null,
    ...overrides
  }
}

describe('countChangedFiles', () => {
  it('counts one per changed path and nothing for a clean tree', () => {
    expect(countChangedFiles(' M src/game.ts\n?? notes.md\n')).toBe(2)
    expect(countChangedFiles('')).toBe(0)
  })
})

describe('parseLastCommit', () => {
  it('reads the commit time in milliseconds and its subject', () => {
    expect(parseLastCommit('1764000000\u0000feat: jump twice\n')).toEqual({
      subject: 'feat: jump twice',
      committedAt: 1764000000000
    })
  })

  it('answers with nothing for a repo without commits', () => {
    expect(parseLastCommit('')).toEqual({ subject: null, committedAt: null })
  })
})

describe('parseAheadCount', () => {
  it('takes the ahead side of the count', () => {
    expect(parseAheadCount('0\t3\n')).toBe(3)
    expect(parseAheadCount('')).toBe(0)
  })
})

describe('sortProjectBoardRows', () => {
  it('puts unfinished work first, then the most recent commit', () => {
    const sorted = sortProjectBoardRows([
      row({ name: 'old', lastCommitAt: 1 }),
      row({ name: 'fresh', lastCommitAt: 9 }),
      row({ name: 'dirty', changedFiles: 2, lastCommitAt: 0 })
    ])
    expect(sorted.map((entry) => entry.name)).toEqual(['dirty', 'fresh', 'old'])
  })
})
