// Shark: the account's models as `agy models` lists them, for the Gemini rows of a chat's model menu.
// Orca's own catalog has no listing for chats on the host's agy, so read the CLI the user signed in.

import { runProcess } from '@orca/process-host'
import { access, constants } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export type AgyModel = { id: string; label: string }

/** One `<id>\t<label>` row per model; the progress line and anything else is skipped. */
export function parseAgyModelList(stdout: string): AgyModel[] {
  const models: AgyModel[] = []
  const seen = new Set<string>()
  for (const line of stdout.split(/\r?\n/)) {
    const [rawId, ...rest] = line.split('\t')
    const id = rawId?.trim() ?? ''
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(id) || rest.length === 0 || seen.has(id)) {
      continue
    }
    seen.add(id)
    models.push({ id, label: rest.join('\t').trim() || id })
  }
  return models
}

const LIST_TIMEOUT_MS = 30_000
const CACHE_MS = 10 * 60_000
let cached: { at: number; models: Promise<AgyModel[]> } | null = null

async function agyCommand(home: string): Promise<string | null> {
  const candidates = [join(home, '.local', 'bin', 'agy'), join(home, '.gemini', 'bin', 'agy')]
  for (const path of candidates) {
    const found = await access(path, constants.X_OK).then(
      () => true,
      () => false
    )
    if (found) {
      return path
    }
  }
  return null
}

/** The signed-in account's models, or none when agy is missing, signed out or slow. */
export function listAntigravityModels(now = Date.now(), home = homedir()): Promise<AgyModel[]> {
  if (cached && now - cached.at < CACHE_MS) {
    return cached.models
  }
  const models = agyCommand(home).then((command) =>
    command
      ? runProcess({
          program: command,
          args: ['models'],
          cwd: home,
          timeoutMs: LIST_TIMEOUT_MS,
          maxOutputBytes: 1024 * 1024
        }).then(
          (result) =>
            result.timedOut || result.code !== 0 ? [] : parseAgyModelList(String(result.stdout)),
          () => []
        )
      : []
  )
  const entry = { at: now, models }
  cached = entry
  // An empty answer (signed out, offline) is asked again next time instead of kept.
  void models.then((list) => {
    if (list.length === 0 && cached === entry) {
      cached = null
    }
  })
  return models
}
