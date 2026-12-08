import { z } from 'zod'

// Shark: the desktop's test screens as a paired phone reads and drives them.

export const TestScreenRegisterMacApp = z.object({
  id: z.string().min(1),
  app: z.string().min(1),
  name: z.string().min(1)
})

export const TestScreenUnregisterMacApp = z.object({ id: z.string().min(1) })

export const TestScreenList = z.object({ worktree: z.string().optional() })

export const TestScreenRef = z.object({
  screen: z.string().min(1),
  worktree: z.string().optional()
})

const Unit = z.number().finite()

export const TestScreenAction = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('tap'), x: Unit, y: Unit }),
  z.object({
    kind: z.literal('scroll'),
    x: Unit,
    y: Unit,
    direction: z.enum(['up', 'down', 'left', 'right'])
  }),
  z.object({ kind: z.literal('text'), text: z.string().max(2000) }),
  z.object({ kind: z.literal('key'), key: z.enum(['return', 'backspace', 'escape', 'tab']) }),
  z.object({ kind: z.literal('home') })
])

export const TestScreenInput = TestScreenRef.extend({ action: TestScreenAction })

// Shark: the phone opens the dev server itself, so it asks for an address it can reach.
export const TestScreenWebPreview = z.object({
  url: z.string().min(1).max(2000),
  // Why: a public tunnel is opt-in; the phone asks for it only when Wi-Fi cannot reach the Mac.
  outside: z.boolean().optional()
})

export const TestScreenWebPreviewClose = z.object({
  id: z.string().min(1).max(32),
  outside: z.boolean().optional()
})
