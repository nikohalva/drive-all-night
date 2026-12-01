import { CITIES } from '../src/config/cities';
import { CARAVAN_CAP } from '../src/config/escorts';
import { BALANCE } from '../src/config/balance';
import { allyCount, isMineOpen, mineById, siegeReady, strongholdId } from '../src/sim/barons';
import { crewAt, isCrewed, seatsAt } from '../src/sim/crew';
import { endGameScenario } from '../src/sim/end-game';
import { escortStats } from '../src/sim/escort-stats';
import { newGame } from '../src/sim/game-state';
import { SAVE_KEY, saveGame, type KV } from '../src/sim/save';
import { vehicleStats } from '../src/sim/vehicle';
import { cityPos, nearestCopy } from '../src/sim/world';

const SEEDS = [1, 2, 3, 42, 999, 123456];

test('a fully kitted juggernaut leads a full fleet of crewed gunships', () => {
  const s = endGameScenario(1);
  const v = s.vehicle;
  expect(v.hullId).toBe('juggernaut');
  for (const parts of Object.values(v.fitted)) for (const id of parts) expect(id).toMatch(/-3$/);
  expect(v.hp).toBe(vehicleStats(v).maxHp);
  expect(s.caravan).toHaveLength(CARAVAN_CAP.juggernaut);
  for (const e of s.caravan) {
    expect(e.kind).toBe('gunship');
    expect(e.hp).toBe(escortStats(e).hp);
    expect(isCrewed(s, e.id)).toBe(true);
    expect(crewAt(s, e.id)).toHaveLength(seatsAt(s, e.id));
  }
  expect(crewAt(s, 'lead')).toHaveLength(seatsAt(s, 'lead'));
  expect(new Set(s.crew.map((m) => m.id)).size).toBe(s.crew.length);
});

test('every other mine is an ally, so the stronghold can be attacked', () => {
  const s = endGameScenario(1);
  expect(allyCount(s)).toBe(11);
  expect(siegeReady(s)).toBe(true);
  expect(s.known).toContain(strongholdId(s.seed));
});

test('it starts beside a city that is close to the open stronghold', () => {
  for (const seed of SEEDS) {
    const s = endGameScenario(seed);
    const hold = mineById(seed, strongholdId(seed))!;
    const dy = Math.abs(nearestCopy(hold.y, s.player.y) - s.player.y);
    expect(Math.hypot(hold.x - s.player.x, dy)).toBeLessThan(900);
    expect(isMineOpen(hold, s.t)).toBe(true);
    const beside = CITIES.some((c) => {
      const at = cityPos(c.id, s.t);
      return Math.hypot(at.x - s.player.x, nearestCopy(at.y, s.player.y) - s.player.y) <= BALANCE.DOCK_RADIUS;
    });
    expect(beside).toBe(true);
  }
});

test('a test run never writes the save', () => {
  const store = new Map<string, string>([[SAVE_KEY, 'my real game']]);
  const kv: KV = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) };
  expect(saveGame(endGameScenario(1), kv)).toBe(false);
  expect(store.get(SAVE_KEY)).toBe('my real game');
  expect(saveGame(newGame(1), kv)).toBe(true);
});
