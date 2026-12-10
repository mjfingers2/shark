// Shark: whether a long chat carries on by itself in a fresh session, or waits for a button.

export type AutoContinueSettings = {
  /** Unset means on; false puts the hand-off back on a button the user presses. */
  autoContinueWhenContextFills?: boolean
}

export function autoContinuesWhenContextFills(settings: AutoContinueSettings): boolean {
  return settings.autoContinueWhenContextFills !== false
}
