// Shark: turns what the user typed into either a dev server on this computer or an ordinary
// web address, and works out the address an iPad on the same Wi-Fi can open. Pure on purpose,
// so the proxy shell stays thin.

export type DevPreviewTarget = { port: number; path: string }

/** What the user typed: a server on this computer, or any other site the phone can open itself. */
export type WebTestTarget =
  | { kind: 'local'; port: number; path: string }
  | { kind: 'remote'; url: string }

export type NetworkInterfaceAddress = {
  address: string
  family: string | number
  internal: boolean
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'])

/** Private IPv4 ranges, most-wanted first: home Wi-Fi, then the other two. */
const LAN_PREFIX_ORDER = ['192.168.', '10.', '172.']

function readPort(value: string): number | null {
  if (!/^\d{1,5}$/.test(value)) {
    return null
  }
  const port = Number(value)
  return port >= 1 && port <= 65535 ? port : null
}

function normalizePath(pathname: string, search: string): string {
  const path = `${pathname || '/'}${search}`
  return path.startsWith('/') ? path : `/${path}`
}

function readUrl(trimmed: string): URL | null {
  // Why: people type "example.com" far more often than they type the scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
  const guessed = hasScheme ? trimmed : `https://${trimmed}`
  let url: URL
  try {
    url = new URL(guessed)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null
  }
  // Why: a bare "localhost:5173" parses as the "localhost:" scheme, so it needs http, not https.
  if (!hasScheme && LOCAL_HOSTS.has(url.hostname.toLowerCase())) {
    return readUrl(`http://${trimmed}`)
  }
  return url
}

function looksLikeASite(hostname: string): boolean {
  // Why: without this a typo such as "5173x" would be opened as a web address.
  return hostname.includes('.') || hostname.startsWith('[')
}

/**
 * Reads "5173", "localhost:5173", "example.com", "https://my-game.vercel.app/play" and the like.
 * Returns null when it is neither a dev server on this computer nor a usable web address.
 */
export function parseWebTestTarget(input: string): WebTestTarget | null {
  const trimmed = input.trim()
  if (trimmed === '') {
    return null
  }
  const bare = readPort(trimmed)
  if (bare !== null) {
    return { kind: 'local', port: bare, path: '/' }
  }
  const url = readUrl(trimmed)
  if (!url) {
    return null
  }
  if (LOCAL_HOSTS.has(url.hostname.toLowerCase())) {
    const port = readPort(url.port)
    return port === null
      ? null
      : { kind: 'local', port, path: normalizePath(url.pathname, url.search) }
  }
  return looksLikeASite(url.hostname) ? { kind: 'remote', url: url.toString() } : null
}

/** The dev-server-only reading, for the relay and the tunnel. */
export function parseDevPreviewTarget(input: string): DevPreviewTarget | null {
  const target = parseWebTestTarget(input)
  return target?.kind === 'local' ? { port: target.port, path: target.path } : null
}

/**
 * Picks the Wi-Fi address other devices can reach. Takes what os.networkInterfaces() gives,
 * so this stays testable.
 */
export function pickLanAddress(
  interfaces: Record<string, NetworkInterfaceAddress[] | undefined>
): string | null {
  const candidates: string[] = []
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      const isIpv4 = entry.family === 'IPv4' || entry.family === 4
      if (isIpv4 && !entry.internal && !entry.address.startsWith('169.254.')) {
        candidates.push(entry.address)
      }
    }
  }
  if (candidates.length === 0) {
    return null
  }
  const ranked = candidates.filter((address) =>
    LAN_PREFIX_ORDER.some((prefix) => address.startsWith(prefix))
  )
  const pool = ranked.length > 0 ? ranked : candidates
  const rank = (value: string) => {
    const index = LAN_PREFIX_ORDER.findIndex((prefix) => value.startsWith(prefix))
    return index === -1 ? LAN_PREFIX_ORDER.length : index
  }
  let best: string | null = null
  for (const address of pool) {
    if (best === null || rank(address) < rank(best)) {
      best = address
    }
  }
  return best
}

/** The address the phone opens. */
export function buildDevPreviewUrl(host: string, port: number, path: string): string {
  const safePath = path.startsWith('/') ? path : `/${path}`
  return `http://${host}:${port}${safePath}`
}
