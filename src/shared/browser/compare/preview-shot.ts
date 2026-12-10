// Shark: proving a change kept the picture — a shot taken before the work, one taken after,
// and the split the viewer drags between them.

export type PreviewShot = {
  image: string
  format: 'png' | 'jpeg'
  url: string
  takenAt: number
}

export function previewShotDataUrl(shot: PreviewShot): string {
  return `data:image/${shot.format};base64,${shot.image}`
}

/** The slider's position as a fraction of the width, kept inside the picture. */
export function clampComparisonSplit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0.5
  }
  return Math.min(1, Math.max(0, value))
}

/** A before shot of another page is not a comparison; the URL has to match. */
export function comparesTheSamePage(before: PreviewShot | undefined, url: string): boolean {
  return before !== undefined && before.url === url
}
