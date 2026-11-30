import { INITIATIVE } from '../src/config/battle';
import {
  currentUnit,
  resolveRound,
  spottedNow,
  startBattle,
  startRound,
  takeTurn,
  type BattleState,
} from '../src/sim/battle';
import { buyEscort } from '../src/sim/caravan';
import type { CrewMember } from '../src/sim/crew';
import { newGame, type GameState } from '../src/sim/game-state';
import { makePirateGroup } from '../src/sim/pirates';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
const hit = () => 0;
const miss = () => 0.99;
const comms = (skill: 1 | 2 | 3): CrewMember => ({
  id: 9, name: 'A B', role: 'comms', skill, trait: 'grump', health: 100, face: 1, post: 'lead', owed: 0, missed: 0,
});
/** Your rig (80), a Night Fox (120) and a Bulwark (75) against a gunship of speed 74. */
const game = (): GameState => {
  let s: GameState = { ...newGame(1), credits: 99999 };
  s = ok(buyEscort(s, 'scout', 1));
  return ok(buyEscort(s, 'guardian', 1));
};
const fight = (s = game()): BattleState => startRound(startBattle(s, makePirateGroup(hit, 1, true)), hit);
const enemy = (b: BattleState) => b.units.find((u) => u.side === 'enemy')!;

test('turns run from fastest to slowest, theirs mixed in with yours', () => {
  expect(fight().queue).toEqual(['escort-1', 'lead', 'escort-2', 'enemy-0']);
  const slow = game();
  const hauler = startRound(
    startBattle({ ...slow, vehicle: { ...slow.vehicle, hullId: 'hauler' } }, makePirateGroup(hit, 1, true)),
    hit,
  );
  expect(hauler.queue).toEqual(['escort-1', 'escort-2', 'enemy-0', 'lead']);
});

test('a comms officer gets your whole caravan moving sooner', () => {
  const s = game();
  const withComms = startBattle({ ...s, crew: [...s.crew, comms(2)] }, makePirateGroup(hit, 1, true));
  expect(withComms.initiativeBonus).toBe(2 * INITIATIVE.PER_COMMS);
  expect(startBattle(s, makePirateGroup(hit, 1, true)).initiativeBonus).toBe(0);
  const hauler = { ...s, vehicle: { ...s.vehicle, hullId: 'hauler' as const }, crew: [...s.crew, comms(2)] };
  const q = startRound(startBattle(hauler, makePirateGroup(hit, 1, true)), hit).queue;
  expect(q.indexOf('lead')).toBeLessThan(q.indexOf('enemy-0'));
});

test('one turn moves one vehicle, then it is the next one', () => {
  let b = fight();
  expect(currentUnit(b)?.uid).toBe('escort-1');
  const before = enemy(b).hp;
  b = takeTurn(b, { type: 'fire', target: 'enemy-0' }, hit);
  expect(enemy(b).hp).toBeLessThan(before);
  expect(b.shots.map((x) => x.from)).toEqual(['escort-1']);
  expect(currentUnit(b)?.uid).toBe('lead');
  expect(b.round).toBe(1);
});

test('raiders take their own turn, and a new round starts after the last', () => {
  let b = fight();
  for (let i = 0; i < 3; i++) b = takeTurn(b, { type: 'brace' }, miss);
  expect(currentUnit(b)?.uid).toBe('enemy-0');
  b = takeTurn(b, undefined, miss);
  expect(b.shots[0]).toMatchObject({ from: 'enemy-0', hostile: true });
  expect(b.round).toBe(2);
  expect(currentUnit(b)?.side).toBe('player');
});

test('bracing and spotting last until that vehicle moves again', () => {
  let b = takeTurn(fight(), { type: 'spot' }, miss);
  expect(spottedNow(b)).toBe(true);
  for (let i = 0; i < 3; i++) b = takeTurn(b, { type: 'brace' }, miss);
  expect(currentUnit(b)?.uid).toBe('escort-1');
  expect(spottedNow(b)).toBe(true);
  b = takeTurn(b, { type: 'brace' }, miss);
  expect(spottedNow(b)).toBe(false);
});

test('a whole round can still be played from one set of orders', () => {
  const r = resolveRound(fight(), { lead: { type: 'fire', target: 'enemy-0' } }, hit);
  expect(r.round).toBe(2);
  expect(r.shots.map((x) => x.from)).toEqual(['lead', 'enemy-0']);
});
