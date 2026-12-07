// Shark: 맥 키체인("orca Safe Storage")을 읽지 않고 켜지게 한다.
// 키체인이 암호 창을 띄우면 그 창이 화면에 안 보일 때가 있고, 그동안 메인 스레드가 멈춰
// Shark 가 "안 켜지는" 것처럼 보였다 (2026-12-06·07). Chromium 의 use-mock-keychain 은
// 키체인 대신 앱 안의 고정 열쇠로 암호화하므로 묻는 창이 아예 생기지 않는다.

export type SwitchCommandLine = {
  hasSwitch(name: string): boolean
  appendSwitch(name: string, value?: string): void
}

const MOCK_KEYCHAIN_SWITCH = 'use-mock-keychain'

/** 맥이면 키체인 대신 가짜 열쇠를 쓰게 한다. 켰으면 true. 첫 창(ready) 전에 불러야 한다. */
export function bypassMacKeychain(commandLine: SwitchCommandLine, platform: string): boolean {
  if (platform !== 'darwin') {
    return false
  }
  if (commandLine.hasSwitch(MOCK_KEYCHAIN_SWITCH)) {
    return false
  }
  commandLine.appendSwitch(MOCK_KEYCHAIN_SWITCH)
  return true
}
