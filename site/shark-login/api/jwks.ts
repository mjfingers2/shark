/**
 * /.well-known/jwks.json — Relay 서버가 입장권 도장을 확인할 때 가져가는 공개 열쇠 목록.
 * 공개 열쇠라 누구에게 보여도 괜찮다 (비밀 열쇠는 Vercel 환경 변수에만 있다).
 */
import { makeJwks } from './_lib/relay-jwt'
import { readRelayKey } from './_lib/server-deps'

export function GET(): Response {
  const relay = readRelayKey()
  const body = relay ? makeJwks(relay.privateKey, relay.kid) : { keys: [] }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' }
  })
}
