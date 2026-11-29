import { buyEscort, caravanStats } from '../src/sim/caravan';
import type { CrewMember } from '../src/sim/crew';
import { buyPart, fitPart, unfitPart } from '../src/sim/economy';
import { newGame, type GameState } from '../src/sim/game-state';
import { fitEscort } from '../src/sim/outfit';
import { radarReach } from '../src/sim/radar';
import { deserialize, serialize } from '../src/sim/save';
import { shopRows, shopSection } from '../src/sim/shop';
import { vehicleStats } from '../src/sim/vehicle';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
const comms = (skill: 0 | 1 | 2 | 3, post: CrewMember['post'] = 'lead'): CrewMember => ({
  id: 90 + skill, name: 'A B', role: 'comms', skill, trait: 'grump', health: 100, face: 1, post, owed: 0, missed: 0,
});
const fitted = (id: string): GameState => {
  const s = newGame(1);
  return ok(fitPart({ ...s, vehicle: { ...s.vehicle, owned: [id] } }, id, 'radar', 0));
};

test('the starting rig has a radar and sees as far as before', () => {
  const s = newGame(1);
  expect(s.vehicle.fitted.radar).toEqual(['radar-1']);
  expect(caravanStats(s).sight).toBe(700);
  expect(caravanStats(ok(unfitPart(s, 'radar', 0))).sight).toBe(300);
});

test('better radars see farther', () => {
  expect(caravanStats(fitted('radar-2')).sight).toBe(300 + 800);
  expect(caravanStats(fitted('radar-3')).sight).toBe(300 + 1300);
});

test('a comms officer aboard the same vehicle gets more out of its radar', () => {
  const s = { ...fitted('radar-2'), crew: [comms(2)] };
  expect(radarReach(s, 'lead')).toBe(800 * 1.5);
  expect(caravanStats(s).sight).toBe(300 + 1200);
  expect(caravanStats({ ...s, crew: [comms(2, null)] }).sight).toBe(300 + 800);
});

test('only the best radar counts, and an escort needs crew to use its own', () => {
  let s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'collector', 1));
  const id = s.caravan[0].id;
  s = { ...s, vehicle: { ...s.vehicle, owned: ['radar-3'] } };
  s = ok(fitEscort(s, 'citadel', id, 'radar', 'radar-3', 'aboard'));
  expect(caravanStats(s).sight).toBe(300 + 1300);
  expect(caravanStats({ ...s, crew: [] }).sight).toBe(700);
});

test('radars are sold in the shop and do not make raiders stronger', () => {
  const radars = shopRows(newGame(1)).filter((r) => shopSection(r) === 'RADAR');
  expect(radars.map((r) => r.id)).toEqual(['radar-2', 'radar-3']);
  expect(radars[0].delta).toBe('RADAR +400');
  const before = vehicleStats(newGame(1).vehicle).strength;
  const rich = ok(buyPart({ ...newGame(1), credits: 9999 }, 'radar-3'));
  expect(vehicleStats(ok(fitPart(rich, 'radar-3', 'radar', 0)).vehicle).strength).toBe(before);
});

test('older saves get a basic radar on every rig', () => {
  let s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'scout', 1));
  const old = JSON.parse(serialize(s));
  old.version = 9;
  delete old.vehicle.fitted.radar;
  const rigFit = { ...old.vehicle.fitted };
  old.garages.citadel.vehicles.push({ id: 50, kind: 'rig', tier: 1, hp: 60, rig: { hullId: 'scout', fitted: rigFit } });
  const loaded = deserialize(JSON.stringify(old))!;
  expect(loaded.version).toBe(10);
  expect(loaded.vehicle.fitted.radar).toEqual(['radar-1']);
  expect(loaded.garages.citadel!.vehicles[0].rig!.fitted.radar).toEqual(['radar-1']);
});
