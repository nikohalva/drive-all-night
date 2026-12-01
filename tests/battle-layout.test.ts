import { unitSpot } from '../src/sim/battle-layout';

/** A plate is the vehicle, its name and its hull bar: this much room keeps two apart. */
const WIDE = 72;
const TALL = 44;

const side = (s: 'player' | 'enemy', front: number, back: number) => [
  ...Array.from({ length: front }, (_, i) => unitSpot(s, 'front', i, front)),
  ...Array.from({ length: back }, (_, i) => unitSpot(s, 'back', i, back)),
];

test('a small row stands in one column, as before', () => {
  expect(unitSpot('player', 'front', 0, 1)).toEqual({ x: 250, y: 150 });
  expect(unitSpot('enemy', 'back', 1, 3)).toEqual({ x: 510, y: 150 });
  expect(unitSpot('player', 'back', 0, 3)).toEqual({ x: 140, y: 100 });
});

test('no two units of a big caravan share the same space', () => {
  for (const [front, back] of [[8, 0], [7, 2], [5, 3], [4, 4], [2, 7], [3, 1]]) {
    for (const s of ['player', 'enemy'] as const) {
      const spots = side(s, front, back);
      spots.forEach((a, i) => {
        // clear of the headings above and the order panel below
        expect(a.y - 20).toBeGreaterThanOrEqual(80);
        expect(a.y + 30).toBeLessThanOrEqual(272);
        for (const b of spots.slice(i + 1)) {
          expect(Math.abs(a.x - b.x) >= WIDE || Math.abs(a.y - b.y) >= TALL).toBe(true);
        }
      });
    }
  }
});
