import { badgedCount, badgedTitle } from '../../../../shared/notifications/attention-title-badge'

// Shark: how the browser client (an iPad on the home screen, say) says the agent finished —
// a beep, a buzz and a dot on the tab, since Safari grants it no system notification.

const BEEP_HZ = 880
const BEEP_SECONDS = 0.18
const VIBRATE_MS = 120

let audioContext: AudioContext | null = null
let unlocked = false

function isAudioContextClass(value: unknown): value is typeof AudioContext {
  return typeof value === 'function'
}

function contextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null
  }
  if (isAudioContextClass(window.AudioContext)) {
    return window.AudioContext
  }
  // Safari still ships the prefixed constructor; iPads reach the app through it.
  const legacy: unknown = Object.getOwnPropertyDescriptor(window, 'webkitAudioContext')?.value
  return isAudioContextClass(legacy) ? legacy : null
}

/** iOS only lets a page make sound after a touch, so the first one opens the audio. */
export function unlockWebAttentionSound(): void {
  if (unlocked) {
    return
  }
  const Context = contextClass()
  if (!Context) {
    return
  }
  audioContext = audioContext ?? new Context()
  void audioContext.resume().catch(() => {})
  unlocked = true
}

function beep(): boolean {
  if (!audioContext || audioContext.state !== 'running') {
    return false
  }
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.frequency.value = BEEP_HZ
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.2, audioContext.currentTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + BEEP_SECONDS)
  oscillator.connect(gain).connect(audioContext.destination)
  oscillator.start()
  oscillator.stop(audioContext.currentTime + BEEP_SECONDS)
  return true
}

function isLookingAtThePage(): boolean {
  return (
    typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus()
  )
}

/** Marks that a turn finished; silent when the person is already looking at the page. */
export function markWebAttention(): boolean {
  if (typeof document === 'undefined' || isLookingAtThePage()) {
    return false
  }
  document.title = badgedTitle(document.title, badgedCount(document.title) + 1)
  navigator.vibrate?.(VIBRATE_MS)
  beep()
  return true
}

export function clearWebAttention(): void {
  if (typeof document !== 'undefined') {
    document.title = badgedTitle(document.title, 0)
  }
}

/** Starts the listeners that open the audio on first touch and clear the dot on return. */
export function watchWebAttention(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return
  }
  const unlock = (): void => unlockWebAttentionSound()
  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
  window.addEventListener('focus', clearWebAttention)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      clearWebAttention()
    }
  })
}
