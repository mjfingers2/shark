/**
 * 바깥 세상(환경 변수, 지금 시각, Supabase)을 만지는 얇은 껍질.
 * 규칙은 shark-auth.ts 에 있고, 여기서는 그 규칙이 쓸 재료만 만든다.
 */
import { createPrivateKey, type KeyObject } from 'node:crypto'
import type { AuthDeps, SupabaseUser } from './shark-auth'

// 게임 런처와 같은 Supabase 프로젝트. 아래 키는 브라우저에도 나가는 공개(publishable) 키다.
export const SUPABASE_URL = 'https://laqgdkuljtterfgvedup.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_UIVOvIEtr_-aZDNEoWTkiQ_kgjX-m6B'

export function makeServerDeps(): AuthDeps | null {
  const secret = process.env.SHARK_AUTH_SECRET
  if (!secret || secret.length < 32) {return null}
  return {
    secret,
    // eslint-disable-next-line no-restricted-properties -- 서버 껍질이라 실제 시각이 필요하다
    now: Date.now(),
    getSupabaseUser,
    relay: readRelayKey() ?? undefined
  }
}

export const RELAY_ISSUER = 'https://shark-login-app.vercel.app'
export const RELAY_KEY_ID = 'shark-relay-1'

/** Relay 입장권 도장용 비밀 열쇠 (P-256, PKCS8 PEM 을 base64 로 한 줄로 만든 것). 없으면 null. */
export function readRelayKey(): { privateKey: KeyObject; kid: string; issuer: string } | null {
  const encoded = process.env.SHARK_RELAY_PRIVATE_KEY
  if (!encoded) {return null}
  try {
    const privateKey = createPrivateKey(Buffer.from(encoded, 'base64').toString('utf8'))
    if (privateKey.asymmetricKeyType !== 'ec') {return null}
    return { privateKey, kid: RELAY_KEY_ID, issuer: RELAY_ISSUER }
  } catch {
    return null
  }
}

async function getSupabaseUser(supabaseAccessToken: string): Promise<SupabaseUser | null> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${supabaseAccessToken}` },
      signal: AbortSignal.timeout(10_000)
    })
    if (!response.ok) {return null}
    const user = (await response.json()) as { id?: unknown; email?: unknown; user_metadata?: Record<string, unknown> }
    if (typeof user.id !== 'string' || typeof user.email !== 'string') {return null}
    const name = user.user_metadata?.shark_name
    return {
      id: user.id,
      email: user.email,
      displayName: typeof name === 'string' && name.trim() ? name.trim() : user.email.split('@')[0] ?? user.email
    }
  } catch {
    return null
  }
}

export function replyJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  })
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}
