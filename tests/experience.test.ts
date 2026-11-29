import { CREW_XP, WAGE } from '../src/config/crew';
import { crewTime, grantXp, levelUps, wageOf, xpShare, type CrewMember } from '../src/sim/crew';
import { newGame, type GameState } from '../src/sim/game-state';
import { deserialize, serialize } from '../src/sim/save';

const hand = (patch: Partial<CrewMember> = {}): CrewMember => ({
  id: 1, name: 'MARA VOSS', role: 'driver', skill: 0, trait: 'grump', health: 100, face: 1, post: 'lead', owed: 0, missed: 0, ...patch,
});
const with_ = (...crew: CrewMember[]): GameState => ({ ...newGame(1), crew });

test('a green hand is able after a few minutes of work, and then costs more', () => {
  const s = with_(hand());
  const almost = crewTime(s, CREW_XP.NEEDED[0] - 1);
  expect(almost.crew[0].skill).toBe(0);
  expect(xpShare(almost.crew[0])).toBeGreaterThan(0.9);
  const done = crewTime(almost, 2);
  expect(done.crew[0]).toMatchObject({ skill: 1, xp: 0 });
  expect(wageOf(done.crew[0])).toBe(WAGE[1]);
  expect(levelUps(almost, done)).toEqual(['MARA VOSS IS NOW ABLE. WAGE 25']);
});

test('each level takes longer than the one before, and legend is the top', () => {
  expect(CREW_XP.NEEDED[0]).toBeLessThanOrEqual(300);
  expect(CREW_XP.NEEDED[1]).toBeGreaterThan(2 * CREW_XP.NEEDED[0]);
  expect(CREW_XP.NEEDED[2]).toBeGreaterThan(2 * CREW_XP.NEEDED[1]);
  const legend = crewTime(with_(hand({ skill: 3 })), 1e6);
  expect(legend.crew[0].skill).toBe(3);
  expect(xpShare(legend.crew[0])).toBe(1);
});

test('only people who are working learn: not the reserve, the badly hurt or the unpaid', () => {
  const s = with_(hand({ post: null }), hand({ id: 2, health: 10 }), hand({ id: 3, missed: 1 }));
  const later = crewTime(s, 100);
  expect(later.crew.map((m) => m.xp ?? 0)).toEqual([0, 0, 0]);
});

test('winning a fight teaches as well', () => {
  const s = with_(hand({ skill: 1 }), hand({ id: 2, post: null }));
  const after = grantXp(s, CREW_XP.BATTLE);
  expect(after.crew[0].xp).toBe(CREW_XP.BATTLE);
  expect(after.crew[1].xp ?? 0).toBe(0);
  expect(grantXp(s, 0)).toEqual(s);
});

test('experience is saved, and a broken value is refused', () => {
  const s = crewTime(with_(hand()), 50);
  expect(deserialize(serialize(s))).toEqual(s);
  const bad = JSON.parse(serialize(s));
  bad.crew[0].xp = 'lots';
  expect(deserialize(JSON.stringify(bad))).toBeNull();
});
