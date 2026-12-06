// Shark: where a tap on the phone lands inside a contain-fitted test screen picture.

export type Size = { width: number; height: number }
export type UnitPoint = { x: number; y: number }

/** Returns the tap as 0..1 of the picture, or null when it hits the empty bars around it. */
export function mapTapToPicture(tap: UnitPoint, box: Size, picture: Size): UnitPoint | null {
  if (box.width <= 0 || box.height <= 0 || picture.width <= 0 || picture.height <= 0) {
    return null
  }
  const fit = Math.min(box.width / picture.width, box.height / picture.height)
  const drawnWidth = picture.width * fit
  const drawnHeight = picture.height * fit
  const x = (tap.x - (box.width - drawnWidth) / 2) / drawnWidth
  const y = (tap.y - (box.height - drawnHeight) / 2) / drawnHeight
  if (x < 0 || y < 0 || x > 1 || y > 1) {
    return null
  }
  return { x, y }
}
