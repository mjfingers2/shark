import { describe, expect, it } from 'vitest'
import {
  formatProjectCheckFailureForAgent,
  planProjectChecks,
  tailProjectCheckOutput
} from './project-check-plan'

describe('planProjectChecks', () => {
  it('orders the checks a project has, cheapest failure first', () => {
    const checks = planProjectChecks({
      scripts: { build: 'vite build', test: 'vitest run', typecheck: 'tsc --noEmit' },
      packageManager: 'npm'
    })
    expect(checks.map((check) => check.id)).toEqual(['typecheck', 'test', 'build'])
    expect(checks[0]?.command).toEqual(['npm', 'run', 'typecheck'])
  })

  it('takes the first alias a project spells its typecheck with', () => {
    const checks = planProjectChecks({
      scripts: { tc: 'tsc -p .', 'check-types': 'tsc --noEmit' },
      packageManager: 'pnpm'
    })
    expect(checks).toEqual([
      { id: 'typecheck', script: 'check-types', command: ['pnpm', 'run', 'check-types'] }
    ])
  })

  it('ignores scripts that are blank or not text', () => {
    const checks = planProjectChecks({
      scripts: { lint: '   ', test: 42, build: 'vite build' },
      packageManager: 'npm'
    })
    expect(checks.map((check) => check.id)).toEqual(['build'])
  })
})

describe('tailProjectCheckOutput', () => {
  it('keeps the end of a long log', () => {
    const output = Array.from({ length: 10 }, (_, index) => `line ${index}`).join('\n')
    expect(tailProjectCheckOutput(output, 3)).toBe('line 7\nline 8\nline 9')
  })
})

describe('formatProjectCheckFailureForAgent', () => {
  it('names the command, its exit code and what it printed', () => {
    const message = formatProjectCheckFailureForAgent({
      id: 'typecheck',
      script: 'typecheck',
      command: ['npm', 'run', 'typecheck'],
      exitCode: 2,
      output: 'src/game.ts(3,7): error TS2322'
    })
    expect(message).toBe(
      [
        '`npm run typecheck` failed with exit code 2. Find the cause and fix it:',
        '',
        '```',
        'src/game.ts(3,7): error TS2322',
        '```'
      ].join('\n')
    )
  })
})
