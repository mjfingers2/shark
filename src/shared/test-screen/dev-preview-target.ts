// Shark: turns what the user typed into a dev server port, and works out the address an
// iPad on the same Wi-Fi can open. Pure on purpose, so the proxy shell stays thin.

export type DevPreviewTarget = { port: number; path: string }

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

/**
 * Reads "5173", "localhost:5173", "127.0.0.1:5173/play" or a full URL.
 * Returns null for anything that is not a local dev server.
 */
export function parseDevPreviewTarget(input: string): DevPreviewTarget | null {
  const trimmed = input.trim()
  if (trimmed === '') {
    return null
  }
  const bare = readPort(trimmed)
  if (bare !== null) {
    return { port: bare, path: '/' }
  }
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null
  }
  if (!LOCAL_HOSTS.has(url.hostname.toLowerCase())) {
    return null
  }
  const port = readPort(url.port)
  if (port === null) {
    return null
  }
  return { port, path: normalizePath(url.pathname, url.search) }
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
