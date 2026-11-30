/** One bill for mending the whole caravan. */
import type { TxResult } from './economy';
import { escortStats } from './escort-stats';
import type { GameState } from './game-state';
import { vehicleStats } from './vehicle';

const missing = (hp: number, max: number): number => Math.max(0, max - hp);

/** What it costs to bring every vehicle back to full hull. */
export function damageCost(s: GameState, pricePerHp: number): number {
  const lost =
    missing(s.vehicle.hp, vehicleStats(s.vehicle).maxHp) +
    s.caravan.reduce((n, e) => n + missing(e.hp, escortStats(e).hp), 0);
  return Math.ceil(lost * pricePerHp);
}

/** Mend as much as the credits cover: your rig first, then the caravan in order. */
export function repairAll(s: GameState, pricePerHp: number): TxResult {
  if (damageCost(s, pricePerHp) <= 0) return { ok: false, reason: 'nothing' };
  let credits = s.credits;
  let mended = false;
  const mend = (hp: number, max: number): number => {
    const heal = Math.min(missing(hp, max), Math.floor(credits / pricePerHp));
    if (heal <= 0) return hp;
    credits -= Math.ceil(heal * pricePerHp);
    mended = true;
    return hp + heal;
  };
  const vehicle = { ...s.vehicle, hp: mend(s.vehicle.hp, vehicleStats(s.vehicle).maxHp) };
  const caravan = s.caravan.map((e) => ({ ...e, hp: mend(e.hp, escortStats(e).hp) }));
  return mended ? { ok: true, state: { ...s, credits, vehicle, caravan } } : { ok: false, reason: 'credits' };
}
