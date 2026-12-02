/**
 * The hero character: frames of one 24 fps take, self-hosted in `public/hero/frames`
 * as `f###.webp` (960 × 901). The take runs
 *   eye contact (30–63) → blink + turn right (64–79) → right → up-right → up → up-left → left (80–185)
 *   → [186–203 look down and are left out] → blink + turn front (204–212) → eye contact (213–240).
 * The player walks this as a loop, so every move is real footage.
 */

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

export const heroCharacter = {
  frameUrl: (frame: number) => `/hero/frames/f${String(frame).padStart(3, '0')}.webp`,
  frameSize: { width: 960, height: 901 },
  /** the loop, in playback order; the last frame joins back to the first */
  ring: [...range(30, 185), ...range(204, 240)],
  /** blink stretches cost a little more, so left ↔ right goes over the top instead */
  blinks: [
    [64, 79],
    [204, 212],
  ] as const,
  /** eye contact, one frame on each side of the loop */
  eyeContact: [48, 226],
  /** first pose, and where he returns when the cursor leaves: looking left at the conversation */
  rest: 185,
  /** gaze angle in degrees (0 = viewer's right, 90 = up, 180 = left) → frame */
  angles: [
    [0, 84],
    [25, 95],
    [45, 105],
    [60, 125],
    [80, 140],
    [90, 150],
    [120, 162],
    [145, 170],
    [165, 176],
    [180, 182],
    [190, 185],
  ] as const,
  /** between the eyes, as a share of the frame */
  eyeAt: { x: 0.495, y: 0.372 },
  /** a cursor inside this ellipse is in front of his face → eye contact */
  face: { x: 0.495, y: 0.42, rx: 0.17, ry: 0.24 },
} as const
