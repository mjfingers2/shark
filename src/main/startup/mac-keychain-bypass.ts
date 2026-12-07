// Shark: 맥 키체인("orca Safe Storage")을 읽지 않고 켜지게 한다.
// 키체인이 암호 창을 띄우면 그 창이 화면에 안 보일 때가 있고, 그동안 메인 스레드가
// SecItemCopyMatching 에서 멈춰 Shark 가 "안 켜지는" 것처럼 보였다 (2026-12-06·07).
// use-mock-keychain 을 코드에서 붙이는 것만으로는 Electron safeStorage 가 계속 키체인을 열었다
// (2026-12-07 확인). 그래서 safeStorage 자체를 이번 실행 동안 쓰지 않게 막는다(withhold).
// 대가: Shark 로그인처럼 암호화해 저장하던 비밀 값은 저장되지 않는다.

export type SwitchCommandLine = {
  hasSwitch(name: string): boolean
  appendSwitch(name: string, value?: string): void
}

const MOCK_KEYCHAIN_SWITCH = 'use-mock-keychain'
export const MAC_KEYCHAIN_BYPASS_REASON = 'Shark skips the macOS keychain so a hidden prompt cannot freeze startup'

/** 맥이면 키체인을 쓰지 않게 한다. 막았으면 true. 첫 창(ready) 전에 불러야 한다. */
export function bypassMacKeychain(
  commandLine: SwitchCommandLine,
  platform: string,
  withholdSafeStorage: (reason: string) => void
): boolean {
  if (platform !== 'darwin') {
    return false
  }
  if (!commandLine.hasSwitch(MOCK_KEYCHAIN_SWITCH)) {
    commandLine.appendSwitch(MOCK_KEYCHAIN_SWITCH)
  }
  withholdSafeStorage(MAC_KEYCHAIN_BYPASS_REASON)
  return true
}
