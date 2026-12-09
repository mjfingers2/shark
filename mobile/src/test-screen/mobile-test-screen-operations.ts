import * as z from 'zod'
import { salvagingArray } from '../../../src/shared/zod-salvage'
import { bindDeferredRpcOperation, defineRpcOperation } from '../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../transport/rpc/rpc-operation-result-reader'

// Shark: the desktop's test screens (Mac app tabs and the iOS simulator) as the phone sees them.

const listReplySchema = z.looseObject({
  macApps: salvagingArray(z.looseObject({ id: z.string(), name: z.string() })),
  phone: z.boolean().catch(false)
})

const frameReplySchema = z.looseObject({
  image: z.string(),
  width: z.number(),
  height: z.number(),
  title: z.string().catch('')
})

const okReplySchema = z.looseObject({ ok: z.literal(true) })

const webPreviewReplySchema = z.looseObject({
  id: z.string(),
  url: z.string(),
  // Why: only a dev server on the computer can be reopened through a tunnel.
  local: z.boolean().catch(true)
})

export const testScreenListRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'test-screen.list',
    method: 'testScreen.list',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('test-screen-list', listReplySchema)
  })
)

export const testScreenFrameRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'test-screen.frame',
    method: 'testScreen.frame',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('test-screen-frame', frameReplySchema)
  })
)

export const testScreenInputSend = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'test-screen.input',
    method: 'testScreen.input',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('test-screen-input', okReplySchema)
  })
)

export const testScreenWebPreviewOpen = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'test-screen.web-preview',
    method: 'testScreen.webPreview',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('test-screen-web-preview', webPreviewReplySchema)
  })
)

export const testScreenWebPreviewClose = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'test-screen.web-preview-close',
    method: 'testScreen.webPreviewClose',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('test-screen-web-preview-close', okReplySchema)
  })
)
