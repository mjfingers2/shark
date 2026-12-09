import { parseWebTestTarget } from '../../shared/test-screen/dev-preview-target'
import { closeDevPreview, openDevPreview } from './dev-preview-proxy'
import { closePublicPreview, openPublicPreview } from './public-preview-tunnel'

// Shark: the one door the phone knocks on for a web test screen. An ordinary site needs nothing
// from the computer — the phone opens it. A dev server on this computer only listens on 127.0.0.1,
// so at home it gets the Mac's Wi-Fi address, and away from home, only when asked, a tunnel.

export type WebPreview = { id: string; url: string; local: boolean }

const TYPE_HINT =
  'Type a web address, or the dev server port on this computer, for example 5173.'

export async function openWebPreview(input: string, outside: boolean): Promise<WebPreview> {
  const target = parseWebTestTarget(input)
  if (!target) {
    throw new Error(TYPE_HINT)
  }
  if (target.kind === 'remote') {
    return { id: '', url: target.url, local: false }
  }
  if (!outside) {
    const preview = await openDevPreview(input)
    return { ...preview, local: true }
  }
  const url = await openPublicPreview(target.port, target.path)
  return { id: String(target.port), url, local: true }
}

export function closeWebPreview(id: string, outside: boolean): void {
  if (id === '') {
    return
  }
  if (outside) {
    closePublicPreview(Number(id))
    return
  }
  closeDevPreview(id)
}
