import {
  createServer,
  request as httpRequest,
  type IncomingMessage,
  type Server,
  type ServerResponse
} from 'node:http'
import { connect, type Socket } from 'node:net'
import { networkInterfaces } from 'node:os'
import {
  buildDevPreviewUrl,
  parseDevPreviewTarget,
  pickLanAddress
} from '../../shared/test-screen/dev-preview-target'

// Shark: lets the phone open a dev server that only listens on the Mac's 127.0.0.1, by putting a
// thin relay on the Wi-Fi address in front of it. The page then runs on the phone itself instead
// of being screencast from the Mac. One relay per dev server port; it closes when nobody holds it.

export type DevPreview = { id: string; url: string }

type Entry = { server: Server; port: number; targetPort: number; holders: number }

const entries = new Map<number, Entry>()

function listen(server: Server): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    // Why: 0.0.0.0 is the point — the phone cannot reach a 127.0.0.1 dev server.
    server.listen(0, '0.0.0.0', () => {
      const address = server.address()
      if (address === null || typeof address === 'string') {
        reject(new Error('dev preview relay did not take a port'))
        return
      }
      resolve(address.port)
    })
  })
}

function pipeRequest(
  targetPort: number,
  incoming: IncomingMessage,
  response: ServerResponse
): void {
  const upstream = httpRequest(
    {
      host: '127.0.0.1',
      port: targetPort,
      method: incoming.method,
      path: incoming.url ?? '/',
      headers: { ...incoming.headers, host: `127.0.0.1:${targetPort}` }
    },
    (upstreamResponse) => {
      response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers)
      upstreamResponse.pipe(response)
    }
  )
  upstream.on('error', () => {
    if (!response.headersSent) {
      response.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' })
    }
    response.end(`The dev server on port ${targetPort} is not answering. Start it, then reload.`)
  })
  incoming.pipe(upstream)
}

/** Why: Vite's hot reload rides a WebSocket, so the relay has to carry upgrades too. */
function pipeUpgrade(
  targetPort: number,
  incoming: IncomingMessage,
  socket: Socket,
  head: Buffer
): void {
  const upstream = connect(targetPort, '127.0.0.1', () => {
    const headerLines = Object.entries(incoming.headers).flatMap(([name, value]) =>
      Array.isArray(value) ? value.map((each) => `${name}: ${each}`) : [`${name}: ${String(value)}`]
    )
    upstream.write(
      `${incoming.method ?? 'GET'} ${incoming.url ?? '/'} HTTP/1.1\r\n${headerLines.join('\r\n')}\r\n\r\n`
    )
    if (head.length > 0) {
      upstream.write(head)
    }
    upstream.pipe(socket)
    socket.pipe(upstream)
  })
  const drop = () => {
    upstream.destroy()
    socket.destroy()
  }
  upstream.on('error', drop)
  socket.on('error', drop)
}

async function startRelay(targetPort: number): Promise<Entry> {
  const server = createServer((incoming, response) => pipeRequest(targetPort, incoming, response))
  server.on('upgrade', (incoming: IncomingMessage, socket: Socket, head: Buffer) =>
    pipeUpgrade(targetPort, incoming, socket, head)
  )
  const port = await listen(server)
  return { server, port, targetPort, holders: 0 }
}

/**
 * Opens (or reuses) a relay for what the user typed and answers the address the phone opens.
 * Throws a message meant for the user when the input or the network is not usable.
 */
export async function openDevPreview(input: string): Promise<DevPreview> {
  const target = parseDevPreviewTarget(input)
  if (!target) {
    throw new Error(
      'Type the dev server port or its localhost address, for example 5173 or http://localhost:5173.'
    )
  }
  const host = pickLanAddress(networkInterfaces())
  if (!host) {
    throw new Error('This Mac is not on a network, so the phone has no address to reach it at.')
  }
  const existing = entries.get(target.port)
  const entry = existing ?? (await startRelay(target.port))
  entries.set(target.port, entry)
  entry.holders += 1
  return { id: String(target.port), url: buildDevPreviewUrl(host, entry.port, target.path) }
}

/** Lets go of one holder; the relay closes once the last viewer leaves. */
export function closeDevPreview(id: string): void {
  const entry = entries.get(Number(id))
  if (!entry) {
    return
  }
  entry.holders -= 1
  if (entry.holders > 0) {
    return
  }
  entries.delete(entry.targetPort)
  entry.server.close()
  entry.server.closeAllConnections?.()
}
