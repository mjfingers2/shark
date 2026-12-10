import { defineMethod } from '../../core'
import { ProjectBoardStatus } from '../../../../../shared/rpc-contract/project-board/project-board-params'
import { readProjectBoardStatus } from '../../../../project-board/project-board-status'
import { listLocalBoardProjects } from '../../../../project-board/project-board-projects'

export const PROJECT_BOARD_METHODS = [
  defineMethod({
    name: 'projectBoard.status',
    permission: 'workspace',
    params: ProjectBoardStatus,
    handler: async (_params, { runtime }) => ({
      rows: await readProjectBoardStatus(listLocalBoardProjects(runtime))
    })
  })
]
