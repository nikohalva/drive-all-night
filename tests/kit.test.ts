import { REPAIR_KIT } from '../src/config/catalog';
import { ordersFor, resolveRound, startBattle, type BattleState, type Unit } from '../src/sim/battle';
import { buyEscort } from '../src/sim/caravan';
import { newGame, type GameState } from '../src/sim/game-state';
import { makePirateGroup } from '../src/sim/pirates';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
const miss = () => 0.99;
/** Your rig and a tanker, both badly hurt, with one kit. */
const fight = (kits = 1): BattleState => {
  const s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'tanker', 1));
  const hurt = {
    ...s,
    vehicle: { ...s.vehicle, hp: 10, repairKits: kits },
    caravan: s.caravan.map((e) => ({ ...e, hp: 5 })),
  };
  return startBattle(hurt, makePirateGroup(() => 0, 1, true));
};
const unit = (b: BattleState, role: string): Unit => b.units.find((u) => u.role === role)!;

test('every vehicle of yours can use a kit while you have one', () => {
  const b = fight();
  expect(ordersFor(b, unit(b, 'tanker'))).toContain('kit');
  expect(ordersFor(b, unit(b, 'lead'))).toContain('kit');
  expect(ordersFor(fight(0), unit(fight(0), 'tanker'))).not.toContain('kit');
});

test('your rig can use a kit on another vehicle', () => {
  const b = fight();
  const r = resolveRound(b, { lead: { type: 'kit', target: unit(b, 'tanker').uid } }, miss);
  expect(unit(r, 'tanker').hp).toBe(Math.min(40, 5 + REPAIR_KIT.heal));
  expect(unit(r, 'lead').hp).toBe(10);
  expect(r.repairKits).toBe(0);
});

test('another vehicle can use one on itself or on your rig', () => {
  const b = fight(2);
  const tanker = unit(b, 'tanker').uid;
  const self = resolveRound(b, { [tanker]: { type: 'kit' } }, miss);
  expect(unit(self, 'tanker').hp).toBe(40);
  const forRig = resolveRound(b, { [tanker]: { type: 'kit', target: 'lead' } }, miss);
  expect(unit(forRig, 'lead').hp).toBe(10 + REPAIR_KIT.heal);
  expect(forRig.repairKits).toBe(1);
});

test('a kit is only spent once: the second order for it does nothing', () => {
  const b = fight(1);
  const tanker = unit(b, 'tanker').uid;
  const r = resolveRound(b, { lead: { type: 'kit' }, [tanker]: { type: 'kit' } }, miss);
  expect(r.repairKits).toBe(0);
  expect(unit(r, 'lead').hp).toBe(10 + REPAIR_KIT.heal);
  expect(unit(r, 'tanker').hp).toBe(5);
  expect(r.log).toContain('No repair kits left.');
});
