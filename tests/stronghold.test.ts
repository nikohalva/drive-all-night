import { battleLoot, living, startBattle, startRound, takeTurn } from '../src/sim/battle';
import { makePirateGroup } from '../src/sim/pirates';
import { makeBaronGuard, makeClanRider, makeGarrison } from '../src/sim/raids';
import { newGame, type GameState } from '../src/sim/game-state';
import {
  adjustStanding,
  allyCount,
  captureStronghold,
  isStronghold,
  mineSites,
  relation,
  siegeReady,
  statusOf,
  strongholdId,
  swearAlliance,
  tributeCredits,
  tributeX,
} from '../src/sim/barons';
import { deserialize, serialize } from '../src/sim/save';

const mines = mineSites(1);
const hold = mines.find((m) => m.id === strongholdId(1))!;
const others = mines.filter((m) => m !== hold);
const allied = (count: number): GameState => ({
  ...newGame(1),
  credits: 9999,
  vehicle: { ...newGame(1).vehicle, cargo: 50 },
  barons: Object.fromEntries(others.slice(0, count).map((m) => [m.id, { standing: 60, allied: true }])),
});

test('one mine is the stronghold: always hostile, whatever you do', () => {
  expect(mines.filter((m) => isStronghold(1, m.id))).toHaveLength(1);
  const s = { ...allied(0), barons: { [hold.id]: { standing: 90, allied: true } } };
  expect(statusOf(relation(s, hold))).toBe('HOSTILE');
  expect(statusOf(relation(adjustStanding(s, hold.id, 100), hold))).toBe('HOSTILE');
  for (const r of [tributeX(s, hold.id), tributeCredits(s, hold.id), swearAlliance(s, hold.id)]) {
    expect(r).toEqual({ ok: false, reason: 'refused' });
  }
});

test('you can attack once every other mine is your ally', () => {
  expect(others).toHaveLength(11);
  expect(allyCount(allied(10))).toBe(10);
  expect(siegeReady(allied(10))).toBe(false);
  expect(siegeReady(allied(11))).toBe(true);
});

test('winning makes the stronghold yours', () => {
  const s = captureStronghold(allied(11));
  expect(relation(s, hold)).toEqual({ standing: 100, allied: true });
  expect(statusOf(relation(s, hold))).toBe('ALLIED');
  expect(siegeReady(s)).toBe(false); // nothing left to attack
  expect(deserialize(serialize(s))).toEqual(s);
});

test('the garrison is strong, and allied clans ride with you', () => {
  const garrison = makeGarrison();
  expect(garrison.map((p) => p.role)).toEqual(['champion', 'champion', 'crawler', 'mortar', 'mortar']);
  expect(garrison.filter((p) => p.row === 'back')).toHaveLength(2);
  const b = startBattle(allied(11), garrison, [makeClanRider(10), makeClanRider(10)], 'ALLIED CLANS');
  expect(b.units.filter((u) => u.ally)).toHaveLength(2);
  expect(b.units.filter((u) => u.side === 'enemy')).toHaveLength(5);
});

test('the baron rolls out when the gate falls, and only then can you win', () => {
  const rng = () => 0;
  const started = startRound(startBattle(allied(11), makeGarrison(), [], undefined, makeBaronGuard()), rng);
  // one gate defender left, nearly done for, and it is your turn
  const units = started.units.map((u) => (u.side !== 'enemy' ? u : { ...u, hp: u.uid === 'enemy-0' ? 1 : 0 }));
  const after = takeTurn({ ...started, units, queue: ['lead'], turn: 0 }, { type: 'fire', target: 'enemy-0' }, rng);
  expect(after.outcome).toBe('ongoing');
  expect(living(after, 'enemy').map((u) => u.name)).toEqual(['BARON IRONCLAD', 'WAR CRAWLER', 'SIEGE MORTAR']);
  expect(living(after, 'enemy')[0].guns).toHaveLength(4);
  expect(after.queue).toContain('reserve-0');
  expect(after.log.join(' ')).toContain('BARON IRONCLAD rolls out');
  const finished = { ...after, units: after.units.map((u) => (u.side === 'enemy' ? { ...u, hp: u.uid === 'reserve-0' ? 1 : 0 } : u)), queue: ['lead'], turn: 0 };
  expect(takeTurn(finished, { type: 'fire', target: 'reserve-0' }, rng).outcome).toBe('won');
});

test('a fight leaves only a little cargo behind, however strong the raiders', () => {
  expect(battleLoot(makePirateGroup(() => 0, 1, true), () => 0).cargo).toBe(2);
  expect(battleLoot(makePirateGroup(() => 0, 12, false), () => 0).cargo).toBe(20);
});
