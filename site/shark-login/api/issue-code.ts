/**
 * 로그인 화면이 부른다: "이 사람이 로그인했으니 앱으로 돌아갈 코드를 주세요".
 * 본문: { supabaseAccessToken, params: AuthorizeParams }
 */
import { issueCode, type AuthorizeParams } from './_lib/shark-auth'
import { makeServerDeps, readJson, replyJson } from './_lib/server-deps'

export async function POST(request: Request): Promise<Response> {
  const deps = makeServerDeps()
  if (!deps) {return replyJson(500, { error: 'server_not_configured' })}
  const body = (await readJson(request)) as { supabaseAccessToken?: unknown; params?: Partial<AuthorizeParams> } | null
  const params = body?.params ?? {}
  const result = await issueCode(
    typeof body?.supabaseAccessToken === 'string' ? body.supabaseAccessToken : '',
    {
      clientId: String(params.clientId ?? ''),
      redirectUri: String(params.redirectUri ?? ''),
      state: String(params.state ?? ''),
      nonce: String(params.nonce ?? ''),
      codeChallenge: String(params.codeChallenge ?? ''),
      codeChallengeMethod: String(params.codeChallengeMethod ?? '')
    },
    deps
  )
  return result.status === 200
    ? replyJson(200, { redirectTo: result.redirectTo })
    : replyJson(result.status, { error: result.error })
}
