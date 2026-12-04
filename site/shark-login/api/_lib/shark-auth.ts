/**
 * Shark 로그인 서버의 규칙 (순수 로직).
 *
 * 밖에서 부르는 함수는 두 개뿐이다.
 *   - issueCode: 로그인 화면에서 로그인한 사람에게, 앱으로 돌아갈 일회용 코드를 만든다.
 *   - handleDesktopAuth: 앱이 부르는 /v1/desktop/auth/<name> 주소를 처리한다.
 *
 * 시간(now), 비밀 값(secret), Supabase 사용자 확인(getSupabaseUser)은 전부 인자로 받는다.
 * 그래서 이 파일은 네트워크·환경 변수·Date.now 를 직접 만지지 않고, 테스트에서 값을 고정할 수 있다.
 *
 * 토큰은 데이터베이스 없이 "내용.서명" 꼴로 만든다 (HMAC-SHA256). 서명을 만들 수 있는 건
 * secret 을 가진 이 서버뿐이라, 앱이 들고 온 토큰이 진짜인지 서명만 보고 안다.
 */
import { createHash, createHmac, timingSafeEqual, type KeyObject } from 'node:crypto'
import { signRelayJwt } from './relay-jwt'

export const DESKTOP_CLIENT_ID = 'shark-desktop'

export type SupabaseUser = {
  id: string
  email: string
  displayName: string
}

export type AuthDeps = {
  secret: string
  now: number
  getSupabaseUser: (supabaseAccessToken: string) => Promise<SupabaseUser | null>
  /** Relay 입장권 도장. 없으면 relay-token 은 503 (아직 Relay 서버를 안 켠 상태). */
  relay?: { privateKey: KeyObject; kid: string; issuer: string }
}

export type AuthReply = { status: number; body: Record<string, unknown> }

export type AuthorizeParams = {
  clientId: string
  redirectUri: string
  state: string
  nonce: string
  codeChallenge: string
  codeChallengeMethod: string
  localProfileId?: string
}

const CODE_LIFETIME_MS = 2 * 60 * 1000
const ACCESS_LIFETIME_MS = 60 * 60 * 1000
const REFRESH_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000
const LOOPBACK_CALLBACK = /^http:\/\/127\.0\.0\.1:\d{1,5}\/auth\/callback$/
const MAX_FIELD_LENGTH = 512
const RELAY_TOKEN_LIFETIME_MS = 15 * 60 * 1000
const RELAY_HOST_ID = /^[A-Za-z0-9_-]{16}$/

type TokenKind = 'code' | 'access' | 'refresh'

type TokenPayload = {
  kind: TokenKind
  userId: string
  email: string
  displayName: string
  expiresAt: number
  // code 토큰에만 들어가는 값
  codeChallenge?: string
  redirectUri?: string
  nonce?: string
  state?: string
}

// ─── 밖으로 내보내는 함수 1: 일회용 코드 만들기 ─────────────────────────────

/**
 * 로그인한 사람(supabaseAccessToken)에게 앱으로 돌아갈 주소를 만들어 준다.
 * 돌려주는 redirectTo 로 브라우저를 보내면 앱이 code 를 받는다.
 */
export async function issueCode(
  supabaseAccessToken: string,
  params: AuthorizeParams,
  deps: AuthDeps
): Promise<{ status: 200; redirectTo: string } | { status: 400 | 401; error: string }> {
  const problem = findAuthorizeProblem(params)
  if (problem) {return { status: 400, error: problem }}
  // Supabase 로그인 표(JWT)는 1,000글자 가까이 되기도 해서 따로 넉넉하게 본다.
  if (typeof supabaseAccessToken !== 'string' || supabaseAccessToken.length === 0 || supabaseAccessToken.length > 8192) {
    return { status: 401, error: 'not_signed_in' }
  }

  const user = await deps.getSupabaseUser(supabaseAccessToken)
  if (!user) {return { status: 401, error: 'not_signed_in' }}

  const code = signToken(
    {
      kind: 'code',
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      expiresAt: deps.now + CODE_LIFETIME_MS,
      codeChallenge: params.codeChallenge,
      redirectUri: params.redirectUri,
      nonce: params.nonce,
      state: params.state
    },
    deps.secret
  )
  const target = new URL(params.redirectUri)
  target.searchParams.set('code', code)
  target.searchParams.set('state', params.state)
  return { status: 200, redirectTo: target.toString() }
}

// ─── 밖으로 내보내는 함수 2: 앱이 부르는 주소 처리 ───────────────────────────

/**
 * name 은 /v1/desktop/auth/ 뒤의 이름 (session, refresh, capabilities …).
 * bearer 는 Authorization: Bearer 뒤의 값 (없으면 빈 문자열).
 */
export async function handleDesktopAuth(
  name: string,
  body: unknown,
  bearer: string,
  deps: AuthDeps
): Promise<AuthReply> {
  const input = isRecord(body) ? body : {}
  switch (name) {
    case 'session':
      return exchangeCode(input, deps)
    case 'refresh':
    case 'profile': {
      const payload = verifyToken(input.refreshToken, 'refresh', deps)
      if (!payload) {return { status: 401, body: { error: 'invalid_refresh_token' } }}
      return { status: 200, body: makeSession(payload, deps) }
    }
    case 'capabilities':
    case 'org': {
      const payload = verifyToken(bearer, 'access', deps)
      if (!payload) {return { status: 401, body: { error: 'invalid_access_token' } }}
      return {
        status: 200,
        body: { cloud: makeCloud(payload, deps.now), organizations: [], capabilities: makeCapabilities(deps.now) }
      }
    }
    case 'logout':
      // 토큰을 서버에 저장하지 않으니 지울 것도 없다. 앱이 자기 쪽 토큰을 지운다.
      return { status: 200, body: { ok: true } }
    case 'relay-token':
      return issueRelayToken(input, bearer, deps)
    case 'connector-token':
      // 커넥터는 Orca 회사 서버가 있어야 돌아가서 Shark 계정으로는 못 준다.
      return { status: 403, body: { error: 'not_supported_by_shark' } }
    default:
      return { status: 404, body: { error: 'not_found' } }
  }
}

// ─── 안에서만 쓰는 함수들 ────────────────────────────────────────────────

/** 앱이 Relay 서버에 들어갈 입장권을 달라고 할 때. 앱은 {relayToken, expiresAt} 만 받아들인다. */
function issueRelayToken(input: Record<string, unknown>, bearer: string, deps: AuthDeps): AuthReply {
  if (!deps.relay) {return { status: 503, body: { error: 'relay_not_configured' } }}
  const payload = verifyToken(bearer, 'access', deps)
  if (!payload) {return { status: 401, body: { error: 'invalid_access_token' } }}
  if (typeof input.relayHostId !== 'string' || !RELAY_HOST_ID.test(input.relayHostId)) {
    return { status: 400, body: { error: 'invalid_relay_host_id' } }
  }
  if (!isShortString(input.hostPublicKeyB64)) {return { status: 400, body: { error: 'invalid_host_public_key' } }}
  const expiresAt = deps.now + RELAY_TOKEN_LIFETIME_MS
  const relayToken = signRelayJwt(
    {
      iss: deps.relay.issuer,
      aud: 'orca-relay',
      sub: payload.userId,
      prof: `shark-${payload.userId}`,
      relayHostId: input.relayHostId,
      purpose: 'host-control',
      iat: Math.floor(deps.now / 1000),
      exp: Math.floor(expiresAt / 1000)
    },
    deps.relay.privateKey,
    deps.relay.kid
  )
  return { status: 200, body: { relayToken, expiresAt } }
}

function exchangeCode(input: Record<string, unknown>, deps: AuthDeps): AuthReply {
  const fail = (error: string): AuthReply => ({ status: 400, body: { error } })
  const payload = verifyToken(input.code, 'code', deps)
  if (!payload) {return fail('invalid_code')}
  if (input.redirectUri !== payload.redirectUri) {return fail('redirect_uri_mismatch')}
  if (input.state !== payload.state) {return fail('state_mismatch')}
  if (input.nonce !== payload.nonce) {return fail('nonce_mismatch')}
  if (typeof input.codeVerifier !== 'string' || !isShortString(input.codeVerifier)) {return fail('invalid_code_verifier')}
  if (makeChallenge(input.codeVerifier) !== payload.codeChallenge) {return fail('invalid_code_verifier')}
  return { status: 200, body: makeSession(payload, deps) }
}

function makeSession(payload: TokenPayload, deps: AuthDeps): Record<string, unknown> {
  const who = { userId: payload.userId, email: payload.email, displayName: payload.displayName }
  const expiresAt = deps.now + ACCESS_LIFETIME_MS
  return {
    accessToken: signToken({ kind: 'access', ...who, expiresAt }, deps.secret),
    refreshToken: signToken({ kind: 'refresh', ...who, expiresAt: deps.now + REFRESH_LIFETIME_MS }, deps.secret),
    expiresAt,
    cloud: makeCloud(payload, deps.now),
    organizations: [],
    capabilities: makeCapabilities(deps.now)
  }
}

function makeCloud(payload: TokenPayload, now: number): Record<string, unknown> {
  return {
    cloudProfileId: `shark-${payload.userId}`,
    userId: payload.userId,
    email: payload.email,
    displayName: payload.displayName,
    linkedAt: now
  }
}

function makeCapabilities(now: number): Record<string, unknown> {
  return { flags: {}, refreshedAt: now }
}

function findAuthorizeProblem(params: AuthorizeParams): string | null {
  if (params.clientId !== DESKTOP_CLIENT_ID) {return 'unknown_client'}
  if (!LOOPBACK_CALLBACK.test(params.redirectUri)) {return 'invalid_redirect_uri'}
  if (params.codeChallengeMethod !== 'S256') {return 'unsupported_challenge_method'}
  for (const value of [params.state, params.nonce, params.codeChallenge]) {
    if (!isShortString(value)) {return 'invalid_request'}
  }
  return null
}

function makeChallenge(codeVerifier: string): string {
  return createHash('sha256').update(codeVerifier).digest('base64url')
}

function signToken(payload: TokenPayload, secret: string): string {
  const content = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${content}.${makeSignature(content, secret)}`
}

function verifyToken(token: unknown, kind: TokenKind, deps: AuthDeps): TokenPayload | null {
  if (typeof token !== 'string' || token.length > 4096) {return null}
  const [content, signature, extra] = token.split('.')
  if (!content || !signature || extra !== undefined) {return null}
  const expected = Buffer.from(makeSignature(content, deps.secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {return null}
  let payload: unknown
  try {
    payload = JSON.parse(Buffer.from(content, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (!isRecord(payload) || payload.kind !== kind) {return null}
  if (typeof payload.expiresAt !== 'number' || payload.expiresAt <= deps.now) {return null}
  return payload as TokenPayload
}

function makeSignature(content: string, secret: string): string {
  return createHmac('sha256', secret).update(content).digest('base64url')
}

function isShortString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_FIELD_LENGTH
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
