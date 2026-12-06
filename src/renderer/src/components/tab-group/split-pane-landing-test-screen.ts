import { landingQueryMatches } from './split-pane-landing-item'

// Shark: an empty pane offers one "Test Screen" row; choosing it reveals Web / iPhone / Mac app.
type Row = { label: string }

/** Rows to show for the test screen: the row itself, plus its choices once opened. A search
 *  skips the extra step and lists the matching choices directly. */
export function arrangeTestScreenRows<T extends Row>(
  testScreenRow: T,
  choices: readonly T[],
  { open, query }: { open: boolean; query: string }
): T[] {
  if (choices.length === 0) {
    return []
  }
  if (query.trim() !== '') {
    const parentMatches = landingQueryMatches(testScreenRow.label, query)
    return choices.filter((choice) => parentMatches || landingQueryMatches(choice.label, query))
  }
  return open ? [testScreenRow, ...choices] : [testScreenRow]
}
