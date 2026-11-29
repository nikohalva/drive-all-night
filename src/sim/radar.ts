/** How far each vehicle's radar reaches, with whoever is working it. */
import { PARTS } from '../config/catalog';
import { CREW } from '../config/crew';
import { crewBonus, type Post } from './crew';
import type { GameState } from './game-state';

/** What you can see with your own eyes, radar or not. */
export const EYE_SIGHT = 300;

/** The radar part fitted to a vehicle, if any. */
export function radarId(s: GameState, post: Post): string | null {
  if (post === null) return null;
  if (post === 'lead') return s.vehicle.fitted.radar?.[0] ?? null;
  const e = s.caravan.find((x) => x.id === post);
  if (!e) return null;
  return (e.rig ? e.rig.fitted.radar?.[0] : e.fitted?.radar) ?? null;
}

/** The radar's range as the comms officer aboard works it. */
export function radarReach(s: GameState, post: Post): number {
  const id = radarId(s, post);
  const range = id ? (PARTS[id]?.stats.sight ?? 0) : 0;
  return range * (1 + CREW.COMMS_RADAR * crewBonus(s, post, 'comms'));
}
