import { createServer, type Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { closeDevPreview, openDevPreview } from './dev-preview-proxy'

/** A stand-in dev server that only listens where the phone cannot reach it. */
function startLoopbackServer(body: string): Promise<{ server: Server; port: number }> {
  const server = createServer((_incoming, response) => {
    response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' })
    response.end(body)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = address !== null && typeof address !== 'string' ? address.port : 0
      resolve({ server, port })
    })
  })
}

const opened: string[] = []

afterEach(() => {
  for (const id of opened.splice(0)) {
    closeDevPreview(id)
  }
})

async function open(input: string) {
  const preview = await openDevPreview(input)
  opened.push(preview.id)
  return preview
}

describe('openDevPreview', () => {
  it('serves a loopback-only dev server at an address the phone can open', async () => {
    const { server, port } = await startLoopbackServer('hello from the dev server')
    try {
      const preview = await open(String(port))
      expect(preview.url).not.toContain('127.0.0.1')
      expect(preview.url).not.toContain('localhost')
      const answer = await fetch(preview.url)
      expect(answer.status).toBe(200)
      await expect(answer.text()).resolves.toBe('hello from the dev server')
    } finally {
      server.close()
    }
  })

  it('keeps the path the user typed', async () => {
    const { server, port } = await startLoopbackServer('ok')
    try {
      const preview = await open(`http://localhost:${port}/play?level=2`)
      expect(preview.url.endsWith('/play?level=2')).toBe(true)
    } finally {
      server.close()
    }
  })

  it('answers a plain reason when the dev server is not running', async () => {
    const preview = await open('54321')
    const answer = await fetch(preview.url)
    expect(answer.status).toBe(502)
    await expect(answer.text()).resolves.toContain('not answering')
  })

  it('refuses something that is not a local dev server', async () => {
    await expect(openDevPreview('https://example.com')).rejects.toThrow(/dev server port/)
  })

  it('stops answering once the last viewer leaves', async () => {
    const { server, port } = await startLoopbackServer('ok')
    try {
      const preview = await openDevPreview(String(port))
      closeDevPreview(preview.id)
      await expect(fetch(preview.url)).rejects.toThrow()
    } finally {
      server.close()
    }
  })
})
