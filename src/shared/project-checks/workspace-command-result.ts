// Shark: how a workspace command ended, as the desktop reports it back to the window.

export type WorkspaceCommandResult = {
  exitCode: number
  output: string
  canceled: boolean
}
