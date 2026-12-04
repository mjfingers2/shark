import { createHash, createPublicKey, generateKeyPairSync, verify } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { makeJwks } from './relay-jwt'
import { handleDesktopAuth, issueCode, type AuthDeps, type AuthorizeParams } from './shark-auth'

const NOW = 1_800_000_000_000
const VERIFIER = 'a-test-code-verifier-that-is-long-enough-1234567'
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url')
const REDIRECT = 'http://127.0.0.1:53111/auth/callback'

const USER = { id: 'user-1', email: 'kid@example.com', displayName: '민준' }

function makeDeps(overrides: Partial<AuthDeps> = {}): AuthDeps {
  return {
    secret: 'test-secret',
    now: NOW,
    getSupabaseUser: async (token) => (token === 'good-supabase-token' ? USER : null),
    ...overrides
  }
}

function makeParams(overrides: Partial<AuthorizeParams> = {}): AuthorizeParams {
  return {
    clientId: 'shark-desktop',
    redirectUri: REDIRECT,
    state: 'state-1',
    nonce: 'nonce-1',
    codeChallenge: CHALLENGE,
    codeChallengeMethod: 'S256',
    ...overrides
  }
}

async function signIn(deps = makeDeps()) {
  const issued = await issueCode('good-supabase-token', makeParams(), deps)
  if (issued.status !== 200) {throw new Error('issueCode failed')}
  const code = new URL(issued.redirectTo).searchParams.get('code')!
  return handleDesktopAuth(
    'session',
    { code, codeVerifier: VERIFIER, nonce: 'nonce-1', redirectUri: REDIRECT, state: 'state-1', localProfileId: 'p1' },
    '',
    deps
  )
}

describe('issueCode', () => {
  it('sends the browser back to the app with code and state', async () => {
    const issued = await issueCode('good-supabase-token', makeParams(), makeDeps())
    expect(issued.status).toBe(200)
    if (issued.status !== 200) {return}
    const url = new URL(issued.redirectTo)
    expect(url.origin + url.pathname).toBe(REDIRECT)
    expect(url.searchParams.get('state')).toBe('state-1')
    expect(url.searchParams.get('code')).toBeTruthy()
  })

  it('refuses a redirect that is not the loopback callback', async () => {
    const issued = await issueCode('good-supabase-token', makeParams({ redirectUri: 'https://evil.example/auth/callback' }), makeDeps())
    expect(issued).toEqual({ status: 400, error: 'invalid_redirect_uri' })
  })

  it('refuses someone who is not signed in to Supabase', async () => {
    const issued = await issueCode('wrong-token', makeParams(), makeDeps())
    expect(issued).toEqual({ status: 401, error: 'not_signed_in' })
  })

  it('refuses an unknown app', async () => {
    const issued = await issueCode('good-supabase-token', makeParams({ clientId: 'orca-desktop' }), makeDeps())
    expect(issued).toEqual({ status: 400, error: 'unknown_client' })
  })
})

describe('handleDesktopAuth session', () => {
  it('gives tokens and the account the app shows', async () => {
    const reply = await signIn()
    expect(reply.status).toBe(200)
    expect(reply.body).toMatchObject({
      expiresAt: NOW + 60 * 60 * 1000,
      cloud: { cloudProfileId: 'shark-user-1', userId: 'user-1', email: 'kid@example.com', displayName: '민준' },
      organizations: [],
      capabilities: { flags: {} }
    })
    expect(typeof reply.body.accessToken).toBe('string')
    expect(typeof reply.body.refreshToken).toBe('string')
  })

  it('refuses a stolen code used without the right verifier (PKCE)', async () => {
    const deps = makeDeps()
    const issued = await issueCode('good-supabase-token', makeParams(), deps)
    if (issued.status !== 200) {throw new Error('issueCode failed')}
    const code = new URL(issued.redirectTo).searchParams.get('code')
    const reply = await handleDesktopAuth(
      'session',
      { code, codeVerifier: 'guess', nonce: 'nonce-1', redirectUri: REDIRECT, state: 'state-1' },
      '',
      deps
    )
    expect(reply).toEqual({ status: 400, body: { error: 'invalid_code_verifier' } })
  })

  it('refuses a code older than 2 minutes', async () => {
    const issued = await issueCode('good-supabase-token', makeParams(), makeDeps())
    if (issued.status !== 200) {throw new Error('issueCode failed')}
    const code = new URL(issued.redirectTo).searchParams.get('code')
    const later = makeDeps({ now: NOW + 2 * 60 * 1000 })
    const reply = await handleDesktopAuth(
      'session',
      { code, codeVerifier: VERIFIER, nonce: 'nonce-1', redirectUri: REDIRECT, state: 'state-1' },
      '',
      later
    )
    expect(reply).toEqual({ status: 400, body: { error: 'invalid_code' } })
  })

  it('refuses a code signed with another secret, and junk bodies', async () => {
    const issued = await issueCode('good-supabase-token', makeParams(), makeDeps({ secret: 'other' }))
    if (issued.status !== 200) {throw new Error('issueCode failed')}
    const code = new URL(issued.redirectTo).searchParams.get('code')
    const forged = await handleDesktopAuth('session', { code, codeVerifier: VERIFIER, nonce: 'nonce-1', redirectUri: REDIRECT, state: 'state-1' }, '', makeDeps())
    expect(forged.body).toEqual({ error: 'invalid_code' })
    expect((await handleDesktopAuth('session', null, '', makeDeps())).status).toBe(400)
    expect((await handleDesktopAuth('session', { code: 'a.b.c' }, '', makeDeps())).status).toBe(400)
  })
})

describe('handleDesktopAuth after sign-in', () => {
  it('refresh keeps the same account and gives a new access token', async () => {
    const session = await signIn()
    const later = makeDeps({ now: NOW + 2 * 60 * 60 * 1000 })
    const reply = await handleDesktopAuth('refresh', { refreshToken: session.body.refreshToken }, '', later)
    expect(reply.status).toBe(200)
    expect(reply.body).toMatchObject({ cloud: { userId: 'user-1', cloudProfileId: 'shark-user-1' } })
  })

  it('refresh with a bad token signs the app out (401 invalid_refresh_token)', async () => {
    const session = await signIn()
    expect(await handleDesktopAuth('refresh', { refreshToken: session.body.accessToken }, '', makeDeps())).toEqual({
      status: 401,
      body: { error: 'invalid_refresh_token' }
    })
  })

  it('capabilities needs a live access token', async () => {
    const session = await signIn()
    const ok = await handleDesktopAuth('capabilities', {}, String(session.body.accessToken), makeDeps())
    expect(ok.status).toBe(200)
    const expired = await handleDesktopAuth('capabilities', {}, String(session.body.accessToken), makeDeps({ now: NOW + 61 * 60 * 1000 }))
    expect(expired.status).toBe(401)
  })

  it('logout always succeeds, relay waits for its key, unknown names are 404', async () => {
    expect((await handleDesktopAuth('logout', {}, '', makeDeps())).status).toBe(200)
    expect((await handleDesktopAuth('relay-token', {}, '', makeDeps())).status).toBe(503)
    expect((await handleDesktopAuth('connector-token', {}, '', makeDeps())).status).toBe(403)
    expect((await handleDesktopAuth('nope', {}, '', makeDeps())).status).toBe(404)
  })
})

describe('relay-token', () => {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const relay = { privateKey, kid: 'shark-relay-1', issuer: 'https://shark-login-app.vercel.app' }
  const HOST_ID = 'AbCdEfGh12345678'

  it('gives a signed ES256 ticket the relay server can check with the JWKS', async () => {
    const deps = makeDeps({ relay })
    const session = await signIn(deps)
    const reply = await handleDesktopAuth('relay-token', { relayHostId: HOST_ID, hostPublicKeyB64: 'cHVibGlj' }, String(session.body.accessToken), deps)
    expect(reply.status).toBe(200)
    expect(Object.keys(reply.body).sort()).toEqual(['expiresAt', 'relayToken'])
    expect(reply.body.expiresAt).toBe(NOW + 15 * 60 * 1000)

    const [header, body, signature] = String(reply.body.relayToken).split('.')
    const publicKey = createPublicKey({ key: makeJwks(privateKey, 'shark-relay-1').keys[0] as never, format: 'jwk' })
    const isValid = verify('sha256', Buffer.from(`${header}.${body}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature!, 'base64url'))
    expect(isValid).toBe(true)
    expect(JSON.parse(Buffer.from(header!, 'base64url').toString())).toEqual({ alg: 'ES256', typ: 'JWT', kid: 'shark-relay-1' })
    expect(JSON.parse(Buffer.from(body!, 'base64url').toString())).toEqual({
      iss: relay.issuer,
      aud: 'orca-relay',
      sub: 'user-1',
      prof: 'shark-user-1',
      relayHostId: HOST_ID,
      purpose: 'host-control',
      iat: NOW / 1000,
      exp: (NOW + 15 * 60 * 1000) / 1000
    })
  })

  it('refuses a host id that is not 16 url-safe letters', async () => {
    const deps = makeDeps({ relay })
    const session = await signIn(deps)
    const reply = await handleDesktopAuth('relay-token', { relayHostId: 'short', hostPublicKeyB64: 'cHVibGlj' }, String(session.body.accessToken), deps)
    expect(reply).toEqual({ status: 400, body: { error: 'invalid_relay_host_id' } })
  })

  it('refuses without a live access token (refresh token is not enough)', async () => {
    const deps = makeDeps({ relay })
    const session = await signIn(deps)
    const reply = await handleDesktopAuth('relay-token', { relayHostId: HOST_ID, hostPublicKeyB64: 'cHVibGlj' }, String(session.body.refreshToken), deps)
    expect(reply.status).toBe(401)
  })
})
