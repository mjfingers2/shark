import { defineMethod } from '../../core'
import { ResumeCardRead } from '../../../../../shared/rpc-contract/resume-card/resume-card-params'
import { resolveWorkspacePath } from '../../../../project-checks/workspace-path-resolution'
import { readResumeCard } from '../../../../resume-card/resume-card-read'

export const RESUME_CARD_METHODS = [
  defineMethod({
    name: 'resumeCard.read',
    permission: 'workspace',
    params: ResumeCardRead,
    handler: async (params, { runtime }) => {
      const workspacePath = await resolveWorkspacePath(runtime, params)
      return {
        card: await readResumeCard({
          workspacePath,
          name: params.name ?? workspacePath.split('/').pop() ?? 'project'
        })
      }
    }
  })
]
