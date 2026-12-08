import { execFile } from 'node:child_process'
import { defineMethod } from '../../core'
import {
  TestScreenInput,
  TestScreenList,
  TestScreenRef,
  TestScreenRegisterMacApp,
  TestScreenUnregisterMacApp,
  TestScreenWebPreview,
  TestScreenWebPreviewClose
} from '../../../../../shared/rpc-contract/test-screen/test-screen-params'
import {
  callComputerSidecarAction,
  callComputerSidecarSnapshot
} from '../../../../computer/sidecar-transport/sidecar-client'
import {
  getMacAppScreen,
  listMacAppScreens,
  noteMacAppWindow,
  readPngSize,
  registerMacAppScreen,
  toComputerActionCall,
  unregisterMacAppScreen
} from '../../../../test-screen/test-screen-registry'
import { closeWebPreview, openWebPreview } from '../../../../test-screen/web-preview'

// Shark: lets a paired phone see and drive the desktop's test screens (Mac app tabs and the
// iOS simulator). Only the desktop can choose which Mac apps are shared; see test-screen-registry.

const PHONE_SCREEN = 'phone'

export type TestScreenFrame = {
  image: string
  width: number
  height: number
  title: string
}

function captureSimulatorPng(udid: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    execFile(
      'xcrun',
      ['simctl', 'io', udid, 'screenshot', '--type=png', '-'],
      { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024, timeout: 10_000 },
      (error, stdout) => (error ? reject(error) : resolve(stdout))
    )
  })
}

export const TEST_SCREEN_METHODS = [
  defineMethod({
    name: 'testScreen.registerMacApp',
    permission: 'desktop-control',
    params: TestScreenRegisterMacApp,
    handler: async (params) => {
      registerMacAppScreen(params.id, params.app, params.name)
      return { ok: true as const }
    }
  }),
  defineMethod({
    name: 'testScreen.unregisterMacApp',
    permission: 'desktop-control',
    params: TestScreenUnregisterMacApp,
    handler: async (params) => {
      unregisterMacAppScreen(params.id)
      return { ok: true as const }
    }
  }),
  defineMethod({
    name: 'testScreen.list',
    permission: 'workspace',
    params: TestScreenList,
    handler: async (params, { runtime }) => {
      const sessions = await runtime
        .emulatorList({ worktree: params.worktree })
        .then((result) => result.sessions)
        .catch(() => [])
      return {
        macApps: listMacAppScreens().map((screen) => ({ id: screen.id, name: screen.name })),
        phone: sessions.some((session) => session.backend === 'ios')
      }
    }
  }),
  defineMethod({
    name: 'testScreen.frame',
    permission: 'workspace',
    params: TestScreenRef,
    handler: async (params, { runtime }): Promise<TestScreenFrame> => {
      if (params.screen === PHONE_SCREEN) {
        const { sessions } = await runtime.emulatorList({ worktree: params.worktree })
        const phone = sessions.find((session) => session.backend === 'ios')
        if (!phone) {
          throw new Error('No iPhone simulator is open in Shark on the computer.')
        }
        const png = await captureSimulatorPng(phone.deviceUdid)
        const size = readPngSize(png) ?? { width: 0, height: 0 }
        return { image: png.toString('base64'), ...size, title: 'iPhone' }
      }
      const screen = getMacAppScreen(params.screen)
      if (!screen) {
        throw new Error('This Mac app is no longer open as a test screen on the computer.')
      }
      const result = await callComputerSidecarSnapshot({ app: screen.app, treeDiff: true })
      const { width, height, title } = result.snapshot.window
      noteMacAppWindow(screen.id, { width, height }, result.snapshot.window.id ?? null)
      if (!result.screenshot?.data) {
        throw new Error('The app window could not be captured.')
      }
      return {
        image: result.screenshot.data,
        width: result.screenshot.width,
        height: result.screenshot.height,
        title: title || screen.name
      }
    }
  }),
  defineMethod({
    name: 'testScreen.webPreview',
    permission: 'workspace',
    params: TestScreenWebPreview,
    handler: async (params) => openWebPreview(params.url, params.outside === true)
  }),
  defineMethod({
    name: 'testScreen.webPreviewClose',
    permission: 'workspace',
    params: TestScreenWebPreviewClose,
    handler: async (params) => {
      closeWebPreview(params.id, params.outside === true)
      return { ok: true as const }
    }
  }),
  defineMethod({
    name: 'testScreen.input',
    permission: 'workspace',
    params: TestScreenInput,
    handler: async (params, { runtime }) => {
      const { action } = params
      if (params.screen === PHONE_SCREEN) {
        const target = { worktree: params.worktree }
        if (action.kind === 'tap') {
          const clamp = (value: number) => Math.min(1, Math.max(0, value))
          await runtime.emulatorTap({ ...target, x: clamp(action.x), y: clamp(action.y) })
        } else if (action.kind === 'text') {
          await runtime.emulatorType({ ...target, text: action.text })
        } else if (action.kind === 'key' && action.key === 'return') {
          await runtime.emulatorType({ ...target, text: '\n' })
        } else if (action.kind === 'home') {
          await runtime.emulatorButton({ ...target, name: 'home' })
        }
        return { ok: true as const }
      }
      const screen = getMacAppScreen(params.screen)
      if (!screen) {
        throw new Error('This Mac app is no longer open as a test screen on the computer.')
      }
      const call = toComputerActionCall(screen, action)
      if (call) {
        await callComputerSidecarAction(call.method, call.params)
      }
      return { ok: true as const }
    }
  })
]
