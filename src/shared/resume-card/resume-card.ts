import type { ProjectBoardRow } from '../project-board/project-board-row'

// Shark: "where was I?" when a session opens again — what was last finished, what is still
// unfinished, and what the project's own TODO.md says to do next.

export type ResumeCard = {
  status: ProjectBoardRow
  nextTodo: string | null
}

const TODO_ITEM_PATTERN = /^\s*[-*]\s+\[ \]\s+(.+)$/

/** The first unticked item in a TODO list; null when every box is ticked or there is no list. */
export function nextTodoItem(markdown: string | null): string | null {
  if (markdown === null) {
    return null
  }
  for (const line of markdown.split('\n')) {
    const match = TODO_ITEM_PATTERN.exec(line)
    const item = match?.[1]?.trim()
    if (item !== undefined && item !== '') {
      return item
    }
  }
  return null
}

/** Nothing unfinished and nothing to do next means the card has no news worth opening for. */
export function hasSomethingToResume(card: ResumeCard): boolean {
  return card.status.changedFiles > 0 || card.status.ahead > 0 || card.nextTodo !== null
}
