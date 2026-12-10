import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { nextTodoItem, type ResumeCard } from '../../shared/resume-card/resume-card'
import { readProjectBoardStatus } from '../project-board/project-board-status'

// Shark: what a session shows when it opens again — its git standing plus the project's own
// next TODO item, read where projects in this collection keep it.

const TODO_PATHS = ['TODO.md', 'todo.md', 'docs/TODO.md']
const MAX_TODO_BYTES = 200_000

async function readTodo(workspacePath: string): Promise<string | null> {
  for (const relative of TODO_PATHS) {
    const content = await readFile(join(workspacePath, relative), 'utf8').catch(() => null)
    if (content !== null) {
      return content.slice(0, MAX_TODO_BYTES)
    }
  }
  return null
}

export async function readResumeCard(args: {
  workspacePath: string
  name: string
}): Promise<ResumeCard | null> {
  const [rows, todo] = await Promise.all([
    readProjectBoardStatus([
      { repoId: args.workspacePath, name: args.name, path: args.workspacePath }
    ]),
    readTodo(args.workspacePath)
  ])
  const status = rows[0]
  return status ? { status, nextTodo: nextTodoItem(todo) } : null
}
