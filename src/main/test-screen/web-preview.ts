import { parseDevPreviewTarget } from '../../shared/test-screen/dev-preview-target'
import { closeDevPreview, openDevPreview } from './dev-preview-proxy'
import { closePublicPreview, openPublicPreview } from './public-preview-tunnel'

// Shark: the one door the phone knocks on for a web test screen. At home it hands back the Mac's
// Wi-Fi address; away from home, and only when asked, a Cloudflare tunnel address instead.

export type WebPreview = { id: string; url: string }

export async function openWebPreview(input: string, outside: boolean): Promise<WebPreview> {
  if (!outside) {
    return openDevPreview(input)
  }
  const target = parseDevPreviewTarget(input)
  if (!target) {
    throw new Error(
      'Type the dev server port or its localhost address, for example 5173 or http://localhost:5173.'
    )
  }
  const url = await openPublicPreview(target.port, target.path)
  return { id: String(target.port), url }
}

export function closeWebPreview(id: string, outside: boolean): void {
  if (outside) {
    closePublicPreview(Number(id))
    return
  }
  closeDevPreview(id)
}
