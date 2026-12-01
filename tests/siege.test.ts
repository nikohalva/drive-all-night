import { allyCount, isStronghold, mineSites, siegeReady } from '../src/sim/barons';
import { endGameScenario } from '../src/sim/end-game';
import { newGame, type GameState } from '../src/sim/game-state';
import { clanSides, ridersFor, siegeForces } from '../src/sim/siege';

const others = mineSites(1).filter((m) => !isStronghold(1, m.id));
/** `allies` clans sworn to you, the rest at `standing`. */
const game = (allies: number, standing: number): GameState => ({
  ...newGame(1),
  barons: Object.fromEntries(others.map((m, i) => [m.id, i < allies ? { standing: 60, allied: true } : { standing, allied: false }])),
});

test('four allies are enough to attack', () => {
  expect(siegeReady(game(3, 0))).toBe(false);
  expect(siegeReady(game(4, 0))).toBe(true);
});

test('each clan leans by how it stands with you', () => {
  const odds = (standing: number) => clanSides(game(4, standing))[10].odds;
  expect(clanSides(game(4, 0))).toHaveLength(11);
  expect(clanSides(game(4, 0))[0].odds).toBe(0);
  expect([odds(60), odds(0), odds(-10), odds(-40)]).toEqual([0, 0.15, 0.4, 0.75]);
});

test('one rider for every three allies, up to three', () => {
  expect([4, 6, 7, 9, 11].map(ridersFor)).toEqual([1, 2, 2, 3, 3]);
});

test('clans that join add raiders to both waves, six at most', () => {
  const calm = siegeForces(game(4, -40), () => 0.99);
  const all = siegeForces(game(4, -40), () => 0);
  expect(calm.backers).toEqual([]);
  expect(all.backers).toHaveLength(7);
  expect(all.enemies.length - calm.enemies.length).toBe(3);
  expect(all.reserve.length - calm.reserve.length).toBe(3);
  expect(all.allies).toHaveLength(1);
  expect(all.allies[0].row).toBe('back');
  expect(siegeForces(game(11, 0), () => 0).backers).toEqual([]);
});

test('the test scenario has seven allies and four who are wary or hostile', () => {
  const s = endGameScenario(1);
  expect(allyCount(s)).toBe(7);
  const rest = clanSides(s).filter((c) => c.standing !== 'ALLIED').map((c) => c.standing);
  expect(rest.sort()).toEqual(['HOSTILE', 'HOSTILE', 'WARY', 'WARY']);
  expect(siegeReady(s)).toBe(true);
});
