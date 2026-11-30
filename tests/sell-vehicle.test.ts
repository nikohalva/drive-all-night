import { buyEscort } from '../src/sim/caravan';
import { buyHull, fitPart } from '../src/sim/economy';
import { parkEscort } from '../src/sim/garage';
import { newGame, type GameState } from '../src/sim/game-state';
import { fitEscort } from '../src/sim/outfit';
import { bodyValue, sellVehicle, vehicleParts } from '../src/sim/sell-vehicle';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
/** A tanker MK1 (worth 250) carrying an engine (worth 300), either rolling or parked. */
const game = (parked: boolean): GameState => {
  let s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'tanker', 1));
  s = { ...s, credits: 0, vehicle: { ...s.vehicle, owned: ['engine-2'] } };
  s = ok(fitEscort(s, 'citadel', 1, 'engine', 'engine-2', 'aboard'));
  return parked ? ok(parkEscort(s, 'citadel', 1)) : s;
};

test('a vehicle and its parts are priced separately', () => {
  const e = game(false).caravan[0];
  expect(vehicleParts(e)).toEqual(['engine-2']);
  expect(bodyValue(e)).toBe(250);
});

test('a parked vehicle can be sold, parts and all', () => {
  const s = ok(sellVehicle(game(true), 'citadel', 1, 'garage', true));
  expect(s.credits).toBe(550);
  expect(s.garages.citadel!.vehicles).toEqual([]);
  expect(s.garages.citadel!.parts).toEqual([]);
});

test('keeping the parts puts them in your garage stash', () => {
  const s = ok(sellVehicle(game(true), 'citadel', 1, 'garage', false));
  expect(s.credits).toBe(250);
  expect(s.garages.citadel!.parts).toEqual(['engine-2']);
});

test('a caravan vehicle sells the same way, and its crew stays with you', () => {
  const s = ok(sellVehicle(game(false), 'citadel', 1, 'caravan', false));
  expect(s.caravan).toEqual([]);
  expect(s.crew[0].post).toBeNull();
  expect(s.garages.citadel!.parts).toEqual(['engine-2']);
  // with no garage in this city the parts are sent home
  expect(ok(sellVehicle(game(false), 'ark', 1, 'caravan', false)).garages.citadel!.parts).toEqual(['engine-2']);
});

test('debt is paid first, and you cannot sell what is not there', () => {
  const s = ok(sellVehicle({ ...game(true), debt: 100 }, 'citadel', 1, 'garage', true));
  expect(s).toMatchObject({ debt: 0, credits: 450 });
  expect(sellVehicle(game(true), 'ark', 1, 'garage', true)).toEqual({ ok: false, reason: 'nothing' });
  expect(sellVehicle(game(true), 'citadel', 1, 'caravan', true)).toEqual({ ok: false, reason: 'nothing' });
});

test('an old rig lists every part on it', () => {
  let s: GameState = { ...newGame(1), credits: 99999, vehicle: { ...newGame(1).vehicle, owned: ['engine-2'] } };
  s = ok(fitPart(s, 'engine-2', 'engine', 0));
  s = ok(buyHull(s, 'hauler'));
  const old = s.garages.citadel!.vehicles[0];
  expect(vehicleParts(old)).toContain('engine-2');
  expect(bodyValue(old)).toBe(250);
  const kept = ok(sellVehicle(s, 'citadel', old.id, 'garage', false));
  expect(kept.garages.citadel!.parts).toEqual(vehicleParts(old));
});
