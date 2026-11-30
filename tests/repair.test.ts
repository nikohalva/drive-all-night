import { arrivalSteps } from '../src/sim/arrival';
import { buyEscort } from '../src/sim/caravan';
import { newGame, type GameState } from '../src/sim/game-state';
import { damageCost, repairAll } from '../src/sim/repair';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
/** A rig 20 down and an escort 10 down. */
const battered = (credits = 999): GameState => {
  const s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'tanker', 1));
  return {
    ...s,
    credits,
    vehicle: { ...s.vehicle, hp: 40 },
    caravan: s.caravan.map((e) => ({ ...e, hp: 30 })),
  };
};

test('one repair bill covers your rig and every escort', () => {
  expect(damageCost(battered(), 2)).toBe(60);
  const fixed = ok(repairAll(battered(), 2));
  expect(fixed.credits).toBe(999 - 60);
  expect(fixed.vehicle.hp).toBe(60);
  expect(fixed.caravan[0].hp).toBe(40);
  expect(damageCost(fixed, 2)).toBe(0);
  expect(repairAll(fixed, 2)).toEqual({ ok: false, reason: 'nothing' });
});

test('short of money, your rig is mended first and the rest as far as it goes', () => {
  const part = ok(repairAll(battered(50), 2));
  expect(part.vehicle.hp).toBe(60);
  expect(part.caravan[0].hp).toBe(35);
  expect(part.credits).toBe(0);
  expect(repairAll(battered(1), 2)).toEqual({ ok: false, reason: 'credits' });
});

test('arriving asks about repairs and wounds when there are any', () => {
  const s = battered();
  const hurt = { ...s, crew: s.crew.map((m) => ({ ...m, health: 50 })), vehicle: { ...s.vehicle, cargo: 10 } };
  expect(arrivalSteps(hurt)).toEqual(['sell', 'repair', 'heal']);
  // a mine buys nothing and keeps no paybook
  expect(arrivalSteps({ ...hurt, crew: hurt.crew.map((m) => ({ ...m, owed: 20 })) }, 'mine')).toEqual(['repair', 'heal']);
  expect(arrivalSteps(newGame(1), 'mine')).toEqual([]);
});
