// Shark: the browser client cannot raise a system notification on an iPad, so the tab's own
// title carries the news — a dot and a count until the person looks at the page again.

const BADGE_PATTERN = /^● (?:\((\d+)\) )?/

export function strippedTitle(title: string): string {
  return title.replace(BADGE_PATTERN, '')
}

/** How many turns finished while the page was away, read back off the title. */
export function badgedCount(title: string): number {
  const match = BADGE_PATTERN.exec(title)
  if (!match) {
    return 0
  }
  return match[1] === undefined ? 1 : Number(match[1])
}

/** The title to show for `count` unseen finishes; zero puts the plain title back. */
export function badgedTitle(title: string, count: number): string {
  const plain = strippedTitle(title)
  if (count <= 0) {
    return plain
  }
  return count === 1 ? `● ${plain}` : `● (${count}) ${plain}`
}
