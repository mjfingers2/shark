import { z } from 'zod'

// Shark: a session asks where it left off when it opens again.

export const ResumeCardRead = z
  .object({
    worktree: z.string().min(1).max(400).optional(),
    workspacePath: z.string().min(1).max(4096).optional(),
    name: z.string().min(1).max(200).optional()
  })
  .refine(
    (value) => value.worktree !== undefined || value.workspacePath !== undefined,
    'name the workspace by worktree or workspacePath'
  )
