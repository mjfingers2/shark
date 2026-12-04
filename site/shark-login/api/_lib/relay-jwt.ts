/**
 * Relay 입장권(JWT) 도장 찍기.
 *
 * 밖에서 부르는 함수는 두 개뿐이다.
 *   - signRelayJwt: 로그인한 앱에게 줄 Relay 입장권을 ES256(타원곡선 서명)으로 만든다.
 *   - makeJwks: Relay 서버가 입장권을 검사할 때 쓰는 "공개 열쇠 목록"(JWKS)을 만든다.
 *
 * 비밀 열쇠(privateKey)는 인자로 받는다. 환경 변수는 server-deps.ts 가 읽는다.
 * Relay 서버(cloud/apps/relay)는 iss·aud·ES256·kid 가 맞아야 입장권을 받아 준다.
 */
import { createPublicKey, sign, type KeyObject } from 'node:crypto'

export type RelayJwtClaims = {
  iss: string
  aud: string
  sub: string
  prof: string
  relayHostId: string
  purpose: 'host-control'
  iat: number // 초 단위
  exp: number // 초 단위
}

export function signRelayJwt(claims: RelayJwtClaims, privateKey: KeyObject, kid: string): string {
  const header = encode({ alg: 'ES256', typ: 'JWT', kid })
  const body = encode(claims)
  const signature = sign('sha256', Buffer.from(`${header}.${body}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363' // JWT 는 r||s 64바이트 꼴을 쓴다
  })
  return `${header}.${body}.${signature.toString('base64url')}`
}

export function makeJwks(privateKey: KeyObject, kid: string): { keys: Record<string, unknown>[] } {
  const jwk = createPublicKey(privateKey).export({ format: 'jwk' })
  return { keys: [{ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, kid, alg: 'ES256', use: 'sig' }] }
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}
