import { z } from 'zod'

// Shark: the check button, and any command a workspace runs on its behalf. A client names the
// workspace by its session selector (phones and the browser client) or by its path (this desktop).

export const WorkspaceTarget = z
  .object({
    worktree: z.string().min(1).max(400).optional(),
    workspacePath: z.string().min(1).max(4096).optional()
  })
  .refine(
    (value) => value.worktree !== undefined || value.workspacePath !== undefined,
    'name the workspace by worktree or workspacePath'
  )

export const ProjectCheckPlan = WorkspaceTarget

export const WorkspaceCommandRun = z.object({
  worktree: z.string().min(1).max(400).optional(),
  workspacePath: z.string().min(1).max(4096).optional(),
  runId: z.string().min(1).max(64),
  command: z.array(z.string().min(1).max(2000)).min(1).max(8)
})

export const WorkspaceShellCommandRun = z.object({
  worktree: z.string().min(1).max(400).optional(),
  workspacePath: z.string().min(1).max(4096).optional(),
  runId: z.string().min(1).max(64),
  commandLine: z.string().min(1).max(2000)
})

export const WorkspaceCommandCancel = z.object({ runId: z.string().min(1).max(64) })
