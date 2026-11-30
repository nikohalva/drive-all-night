/** Radar markers: where on the screen to show each raider the caravan can detect. */
import { VIEW } from '../config/view';
import type { Faction } from './raids';

/** Off-screen markers are pinned inside this box, clear of the bottom bar and the corner text. */
export const BLIP_AREA = { left: 10, top: 26, right: VIEW.W - 10, bottom: VIEW.H - 30 } as const;

export interface Blip {
  /** Screen position in game pixels. */
  x: number;
  y: number;
  onScreen: boolean;
  /** Direction from your rig, radians. */
  angle: number;
  distance: number;
  faction: Faction;
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

export function blipsFor(
  groups: readonly { x: number; y: number; faction?: Faction }[],
  rig: { x: number; y: number },
  view: { x: number; y: number },
  zoom: number,
  sight: number,
): Blip[] {
  return groups.flatMap((g) => {
    const distance = Math.hypot(g.x - rig.x, g.y - rig.y);
    if (distance > sight) return [];
    const sx = (g.x - view.x) * zoom;
    const sy = (g.y - view.y) * zoom;
    const onScreen = sx >= 0 && sx <= VIEW.W && sy >= 0 && sy <= VIEW.H - 20;
    return [
      {
        x: onScreen ? sx : clamp(sx, BLIP_AREA.left, BLIP_AREA.right),
        y: onScreen ? sy : clamp(sy, BLIP_AREA.top, BLIP_AREA.bottom),
        onScreen,
        angle: Math.atan2(g.y - rig.y, g.x - rig.x),
        distance: Math.round(distance),
        faction: g.faction ?? 'pirates',
      },
    ];
  });
}
