import { describe, expect, it } from 'vitest'
import { hasSomethingToResume, nextTodoItem } from './resume-card'
import type { ProjectBoardRow } from '../project-board/project-board-row'

const CLEAN: ProjectBoardRow = {
  repoId: 'r',
  name: 'Maze-tycoon',
  path: '/p',
  branch: 'main',
  changedFiles: 0,
  ahead: 0,
  lastCommitSubject: 'feat: lobby cave',
  lastCommitAt: 1764000000000
}

describe('nextTodoItem', () => {
  it('takes the first unticked item', () => {
    expect(nextTodoItem('# TODO\n- [x] done thing\n- [ ] jump twice bug\n- [ ] later')).toBe(
      'jump twice bug'
    )
  })

  it('answers nothing when every box is ticked', () => {
    expect(nextTodoItem('- [x] one\n- [x] two')).toBeNull()
  })

  it('answers nothing when the project has no TODO file', () => {
    expect(nextTodoItem(null)).toBeNull()
  })
})

describe('hasSomethingToResume', () => {
  it('has news when work is unfinished or a TODO item is waiting', () => {
    expect(hasSomethingToResume({ status: { ...CLEAN, changedFiles: 2 }, nextTodo: null })).toBe(
      true
    )
    expect(hasSomethingToResume({ status: CLEAN, nextTodo: 'jump twice bug' })).toBe(true)
  })

  it('has no news for a clean project with an empty list', () => {
    expect(hasSomethingToResume({ status: CLEAN, nextTodo: null })).toBe(false)
  })
})
