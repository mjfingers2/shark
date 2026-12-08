import { spawn, type ChildProcess } from 'node:child_process'
import { joinPublicPreviewPath, readPublicPreviewUrl } from '../../shared/test-screen/public-preview-url'

// Shark: the Wi-Fi address only works at home. This puts a Cloudflare quick tunnel in front of the
// dev server so the phone can open it from anywhere. It is deliberately opt-in: while a tunnel is
// up, anyone who knows its address can reach that dev server, so it starts only when asked and
// stops as soon as the viewer leaves.

const CLOUDFLARED_CANDIDATES = [
  '/opt/homebrew/bin/cloudflared',
  '/usr/local/bin/cloudflared',
  'cloudflared'
]

const ANNOUNCE_TIMEOUT_MS = 30_000

type Tunnel = { child: ChildProcess; url: string; holders: number }

const tunnels = new Map<number, Tunnel>()

function startCloudflared(targetPort: number): ChildProcess {
  let lastError: unknown = null
  for (const command of CLOUDFLARED_CANDIDATES) {
    try {
      // Why: --no-autoupdate keeps a long session from restarting the tunnel under the user.
      return spawn(command, [
        'tunnel',
        '--no-autoupdate',
        '--url',
        `http://127.0.0.1:${targetPort}`
      ])
    } catch (spawnError) {
      lastError = spawnError
    }
  }
  throw lastError instanceof Error ? lastError : new Error('cloudflared could not start')
}

function waitForAnnouncement(child: ChildProcess): Promise<string> {
  return new Promise((resolve, reject) => {
    let log = ''
    const settle = (run: () => void) => {
      clearTimeout(timer)
      child.stdout?.removeAllListeners('data')
      child.stderr?.removeAllListeners('data')
      child.removeAllListeners('error')
      child.removeAllListeners('exit')
      run()
    }
    const read = (chunk: Buffer) => {
      log += chunk.toString()
      const url = readPublicPreviewUrl(log)
      if (url) {
        settle(() => resolve(url))
      }
    }
    const timer = setTimeout(() => {
      settle(() => reject(new Error('The outside-the-house address did not come back in time.')))
    }, ANNOUNCE_TIMEOUT_MS)
    child.stdout?.on('data', read)
    child.stderr?.on('data', read)
    child.on('error', () =>
      settle(() =>
        reject(
          new Error(
            'cloudflared is not installed on this Mac. Install it with: brew install cloudflared'
          )
        )
      )
    )
    child.on('exit', () => settle(() => reject(new Error('cloudflared stopped before answering.'))))
  })
}

/**
 * Opens (or reuses) a tunnel for one dev server port and answers the address the phone opens.
 * The address is public while it lasts, so only open one when the user asks for it.
 */
export async function openPublicPreview(targetPort: number, path: string): Promise<string> {
  const existing = tunnels.get(targetPort)
  if (existing) {
    existing.holders += 1
    return joinPublicPreviewPath(existing.url, path)
  }
  const child = startCloudflared(targetPort)
  let url: string
  try {
    url = await waitForAnnouncement(child)
  } catch (announceError) {
    child.kill()
    throw announceError
  }
  tunnels.set(targetPort, { child, url, holders: 1 })
  return joinPublicPreviewPath(url, path)
}

/** Lets go of one holder; the tunnel closes once the last viewer leaves. */
export function closePublicPreview(targetPort: number): void {
  const tunnel = tunnels.get(targetPort)
  if (!tunnel) {
    return
  }
  tunnel.holders -= 1
  if (tunnel.holders > 0) {
    return
  }
  tunnels.delete(targetPort)
  tunnel.child.kill()
}
