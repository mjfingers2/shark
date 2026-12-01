import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { antigravityHostAcpReady } from './antigravity-host-acp'

// A stand-in `agy acp` that answers initialize at once and lists sessions after LIST_DELAY_MS,
// like a real agy reading a long conversation history on a busy machine.
function fakeAgy(listDelayMs: number, version = '1.5.9'): string {
  return `#!/usr/bin/env node
const send = (message) => process.stdout.write(JSON.stringify(message) + '\\n')
let buffer = ''
process.stdin.on('data', (chunk) => {
  buffer += chunk
  let end
  while ((end = buffer.indexOf('\\n')) >= 0) {
    const line = buffer.slice(0, end)
    buffer = buffer.slice(end + 1)
    if (!line.trim()) continue
    const message = JSON.parse(line)
    if (message.method === 'initialize') {
      send({ jsonrpc: '2.0', id: message.id, result: {
        protocolVersion: 1,
        agentInfo: { name: 'Antigravity ACP Server', version: '${version}' },
        agentCapabilities: { loadSession: true, sessionCapabilities: { resume: {}, list: {} } },
        authMethods: []
      } })
    } else if (message.method === 'session/list') {
      setTimeout(() => send({ jsonrpc: '2.0', id: message.id, result: { sessions: [] } }), ${listDelayMs})
    } else if (message.id !== undefined) {
      send({ jsonrpc: '2.0', id: message.id, result: {} })
    }
  }
})
process.stdin.on('end', () => process.exit(0))
`
}

let folder = ''

async function writeAgy(name: string, script: string): Promise<string> {
  const path = join(folder, name)
  await writeFile(path, script)
  await chmod(path, 0o755)
  return path
}

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'shark-agy-'))
})

afterAll(async () => {
  await rm(folder, { recursive: true, force: true })
})

const env = (): Record<string, string> => ({ PATH: process.env.PATH ?? '', HOME: folder })

describe('antigravityHostAcpReady', () => {
  it('accepts a host agy that answers quickly', async () => {
    const agy = await writeAgy('agy-fast', fakeAgy(0))
    expect(await antigravityHostAcpReady(agy, env(), [])).toBe(true)
  })

  // Reason for the 30 s timeout: the fake agy really waits 5.6 s, past the old 5 s limit under test.
  it('still accepts a host agy whose session list takes over five seconds', async () => {
    // Why (Shark): agy 1.5.9 took 3.8–5.4 s to list a long history while the Mac was busy, and the
    // old 5 s limit then offered a 113 MB download instead of the agy already installed.
    const agy = await writeAgy('agy-slow', fakeAgy(5_600))
    expect(await antigravityHostAcpReady(agy, env(), [])).toBe(true)
  }, 30_000)

  it('refuses an agy older than the first release verified with chats', async () => {
    const agy = await writeAgy('agy-old', fakeAgy(0, '1.4.0'))
    expect(await antigravityHostAcpReady(agy, env(), [])).toBe(false)
  })
})
