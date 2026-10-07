export type PresetId = 'iphone' | 'android'

export type SizePreset = {
  id: PresetId
  width: number
  height: number
  /**
   * Shortest screen (height ÷ width) the image may land on. The phone crops the top and bottom to fill
   * a shorter screen, so the renderer keeps the content inside the safe zone for that crop too.
   */
  minScreenRatio: number
}

/**
 * There is no size picker. On a phone the exact size is detected. These are only used when that isn't
 * possible: on a computer (iPhone shape, the most common) or when a phone reports an implausible size
 * (by platform). Sizes from DESIGN.md §10.
 * - iPhone, most models: 1179 × 2556 (19.5:9). Every Face ID iPhone is 2.16–2.17.
 * - Android, most models: 1080 × 2400 (20:9). Android shapes vary, so the content also fits an 18:9 screen.
 */
export const SIZE_PRESETS: Record<PresetId, SizePreset> = {
  iphone: { id: 'iphone', width: 1179, height: 2556, minScreenRatio: 2.16 },
  android: { id: 'android', width: 1080, height: 2400, minScreenRatio: 2.0 },
}
