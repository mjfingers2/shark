/**
 * 앱이 부르는 /v1/desktop/auth/<name> (vercel.json 이 /api/auth?name=<name> 로 돌려보낸다).
 */
import { handleDesktopAuth } from './_lib/shark-auth'
import { makeServerDeps, readJson, replyJson } from './_lib/server-deps'

export async function POST(request: Request): Promise<Response> {
  const deps = makeServerDeps()
  if (!deps) {return replyJson(500, { error: 'server_not_configured' })}
  const name = new URL(request.url).searchParams.get('name') ?? ''
  const bearer = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const reply = await handleDesktopAuth(name, await readJson(request), bearer, deps)
  return replyJson(reply.status, reply.body)
}
