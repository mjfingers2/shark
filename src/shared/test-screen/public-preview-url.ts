// Shark: reads the address a Cloudflare quick tunnel announces in its log, so the phone can open
// the dev server from anywhere, not only from the same Wi-Fi. Pure, so the spawning shell stays thin.

const TRYCLOUDFLARE_URL = /https:\/\/[a-z0-9][a-z0-9-]*\.trycloudflare\.com/i

/** Answers the first tunnel address the log mentions, or null while it has not announced one. */
export function readPublicPreviewUrl(log: string): string | null {
  const found = TRYCLOUDFLARE_URL.exec(log)
  return found ? found[0].toLowerCase() : null
}

/** Puts the path the user asked for back onto the tunnel address. */
export function joinPublicPreviewPath(tunnelUrl: string, path: string): string {
  const base = tunnelUrl.endsWith('/') ? tunnelUrl.slice(0, -1) : tunnelUrl
  if (path === '' || path === '/') {
    return base
  }
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}
