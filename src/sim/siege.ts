/** Who turns up when you attack the stronghold: every other clan picks a side. */
import { isStronghold, mineSites, relation, statusOf, type Mine, type Standing } from './barons';
import type { GameState } from './game-state';
import type { Pirate } from './pirates';
import { makeBaronGuard, makeClanRaider, makeClanRider, makeGarrison } from './raids';
import type { Rng } from './rng';

/** The chance a clan that is not yours rides out for the baron. */
export const JOIN_ODDS: Record<Standing, number> = {
  ALLIED: 0,
  FRIENDLY: 0,
  NEUTRAL: 0.15,
  WARY: 0.4,
  HOSTILE: 0.75,
};
/** The most clans that can add a raider to the fight. */
const MAX_RAIDERS = 6;
/** One rider joins you for every so many allies. */
const ALLIES_PER_RIDER = 3;
const MAX_RIDERS = 3;

export interface ClanSide {
  mine: Mine;
  standing: Standing;
  /** Chance of joining the baron. */
  odds: number;
}

/** Every clan but the stronghold's, and how it leans. */
export function clanSides(s: GameState): ClanSide[] {
  return mineSites(s.seed)
    .filter((m) => !isStronghold(s.seed, m.id))
    .map((mine) => {
      const standing = statusOf(relation(s, mine));
      return { mine, standing, odds: JOIN_ODDS[standing] };
    });
}

export const ridersFor = (allies: number): number => Math.min(MAX_RIDERS, Math.floor(allies / ALLIES_PER_RIDER));

export interface SiegeForces {
  enemies: Pirate[];
  reserve: Pirate[];
  allies: Pirate[];
  /** Barons who rode out against you. */
  backers: string[];
}

/** Roll who comes, as the attack begins. */
export function siegeForces(s: GameState, rng: Rng): SiegeForces {
  const sides = clanSides(s);
  const backers = sides.filter((c) => c.odds > 0 && rng() < c.odds).map((c) => c.mine.baron);
  const raiders = backers.slice(0, MAX_RAIDERS).map(() => makeClanRaider());
  // the first goes to the gate, the next waits with the Ironclad, and so on
  const gate = raiders.filter((_, i) => i % 2 === 0);
  const guard = raiders.filter((_, i) => i % 2 === 1);
  const allies = Array.from({ length: ridersFor(sides.filter((c) => c.standing === 'ALLIED').length) }, () => ({
    // your riders shoot from behind your line
    ...makeClanRider(10),
    row: 'back' as const,
  }));
  return { enemies: [...makeGarrison(), ...gate], reserve: [...makeBaronGuard(), ...guard], allies, backers };
}
