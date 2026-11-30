/** Internal resolution of the game; the canvas is scaled up from this by whole numbers. */
export const VIEW = { W: 640, H: 360 } as const;

/**
 * The canvas is drawn at this multiple of VIEW and every camera zooms by it. The extra pixels
 * let the road zoom out and move by fractions without dropping rows of art.
 */
export const RENDER_SCALE = 2;
