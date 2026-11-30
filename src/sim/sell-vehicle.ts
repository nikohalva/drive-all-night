/** Selling a caravan or parked vehicle, with the choice of keeping what is bolted to it. */
import type { CityId } from '../config/cities';
import { HOME_GARAGE } from '../config/holdings';
import { caravanStats, type Escort } from './caravan';
import type { TxResult } from './economy';
import { partValue, vehicleResale } from './escort-stats';
import { garageAt, hasGarage, stash } from './garage';
import type { GameState } from './game-state';

export type VehiclePlace = 'caravan' | 'garage';

/** The parts fitted to a vehicle. */
export function vehicleParts(e: Escort): string[] {
  const fitted: (string | null | undefined)[] = e.rig
    ? Object.values(e.rig.fitted).flat()
    : Object.values(e.fitted ?? {});
  return fitted.filter((id): id is string => !!id);
}

/** What the vehicle fetches without its parts. */
export const bodyValue = (e: Escort): number => vehicleResale(e) - vehicleParts(e).reduce((n, id) => n + partValue(id), 0);

export function findVehicle(s: GameState, city: CityId, id: number, from: VehiclePlace): Escort | undefined {
  if (from === 'caravan') return s.caravan.find((x) => x.id === id);
  return hasGarage(s, city) ? garageAt(s, city).vehicles.find((x) => x.id === id) : undefined;
}

/** Take the vehicle out of wherever it is. Its crew stays with you. */
function remove(s: GameState, city: CityId, id: number, from: VehiclePlace): GameState {
  if (from === 'garage') {
    const g = garageAt(s, city);
    return { ...s, garages: { ...s.garages, [city]: { ...g, vehicles: g.vehicles.filter((x) => x.id !== id) } } };
  }
  const after: GameState = {
    ...s,
    caravan: s.caravan.filter((x) => x.id !== id),
    crew: s.crew.map((m) => (m.post === id ? { ...m, post: null } : m)),
  };
  // what no longer fits goes with the vehicle that held it
  const caps = caravanStats(after);
  const vehicle = {
    ...after.vehicle,
    fuel: Math.min(after.vehicle.fuel, caps.tankCap),
    cargo: Math.min(after.vehicle.cargo, caps.cargoCap),
  };
  return { ...after, vehicle };
}

/**
 * Sell a vehicle. Without its parts, they go to your stash: this city's garage, or the one at
 * home if you have none here. Like cargo, the money goes to any debt first.
 */
export function sellVehicle(s: GameState, city: CityId, id: number, from: VehiclePlace, withParts: boolean): TxResult {
  const e = findVehicle(s, city, id, from);
  if (!e) return { ok: false, reason: 'nothing' };
  let next = remove(s, city, id, from);
  if (!withParts) {
    const garage = hasGarage(s, city) ? city : HOME_GARAGE;
    for (const part of vehicleParts(e)) next = stash(next, garage, part);
  }
  const value = withParts ? vehicleResale(e) : bodyValue(e);
  const toDebt = Math.min(next.debt, value);
  return { ok: true, state: { ...next, debt: next.debt - toDebt, credits: next.credits + (value - toDebt) } };
}
