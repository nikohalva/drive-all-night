/** The road camera: it pulls back as you speed up, so you can see trouble coming. */
import { VIEW } from '../config/view';

export const ZOOM = {
  /** At top speed this much of the normal scale is drawn: about 40% more in each direction. */
  OUT: 0.7,
  /** How quickly the view follows, per second. */
  EASE: 1.1,
} as const;

/** Where the rig sits on screen: near the middle, a little low so more of the road shows ahead. */
export const RIG_SCREEN = { x: VIEW.W / 2, y: Math.round(VIEW.H * 0.58) } as const;

export function zoomFor(speed: number, topSpeed: number): number {
  if (topSpeed <= 0) return 1;
  const share = Math.max(0, Math.min(1, speed / topSpeed));
  return 1 - (1 - ZOOM.OUT) * share;
}

export function easeZoom(current: number, target: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-ZOOM.EASE * dt));
}

/** The part of the world on screen when the rig is drawn at screen point `at`. */
export function viewRect(
  rig: { x: number; y: number },
  at: { x: number; y: number },
  zoom: number,
): { x: number; y: number; w: number; h: number } {
  return { x: rig.x - at.x / zoom, y: rig.y - at.y / zoom, w: VIEW.W / zoom, h: VIEW.H / zoom };
}
