import { SMOKE } from '../src/config/catalog';
import { applyBattleResult, autoOrders, ordersFor, resolveRound, startBattle, type BattleState, type Unit } from '../src/sim/battle';
import { buyEscort } from '../src/sim/caravan';
import { buySmoke } from '../src/sim/economy';
import { newGame, type GameState } from '../src/sim/game-state';
import { makePirateGroup } from '../src/sim/pirates';
import { deserialize, serialize } from '../src/sim/save';
import { shotKind } from '../src/sim/shots';
import { shopRows, shopSection } from '../src/sim/shop';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
const hit = () => 0;
const game = (smoke = 2): GameState => {
  const s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'gunship', 1));
  return { ...s, vehicle: { ...s.vehicle, smoke } };
};
const fight = (smoke = 2): BattleState => startBattle(game(smoke), makePirateGroup(hit, 1, true));
const unit = (b: BattleState, role: string): Unit => b.units.find((u) => u.role === role)!;

test('cities sell smoke as a supply', () => {
  const row = shopRows(newGame(1)).find((r) => r.kind === 'smoke')!;
  expect(shopSection(row)).toBe('SUPPLIES');
  expect(row.price).toBe(SMOKE.price);
  const s = ok(buySmoke({ ...newGame(1), credits: 100 }));
  expect(s.vehicle.smoke).toBe(1);
  expect(s.credits).toBe(100 - SMOKE.price);
  expect(buySmoke(newGame(1))).toEqual({ ok: false, reason: 'credits' });
  expect(deserialize(serialize(s))).toEqual(s);
});

test('any vehicle can throw smoke while you have some', () => {
  const b = fight();
  expect(ordersFor(b, unit(b, 'gunship'))).toContain('smoke');
  expect(ordersFor(b, unit(b, 'lead'))).toContain('smoke');
  expect(ordersFor(fight(0), unit(fight(0), 'lead'))).not.toContain('smoke');
});

test('smoke covers a vehicle for two rounds, and nothing in it can shoot', () => {
  // the rig is made quick enough to throw its smoke before the gunship moves
  let b = fight();
  b = { ...b, units: b.units.map((u) => (u.uid === 'lead' ? { ...u, speed: 500 } : u)) };
  const foe = b.units.find((u) => u.side === 'enemy')!;
  const gunship = unit(b, 'gunship').uid;
  b = resolveRound(b, { lead: { type: 'smoke', target: gunship }, [gunship]: { type: 'fire', target: foe.uid } }, hit);
  expect(b.smoke).toBe(1);
  expect(b.log).toContain('LANCE GUNSHIP MK1 cannot see to shoot.');
  expect(b.shots.some((s) => s.from === gunship)).toBe(false);
  expect(unit(b, 'gunship').smoke).toBe(1);
  expect(ordersFor(b, unit(b, 'gunship'))).not.toContain('fire');
  expect(autoOrders(b)[gunship].type).not.toBe('fire');
  b = resolveRound(b, {}, hit);
  expect(unit(b, 'gunship').smoke).toBeUndefined();
  expect(ordersFor(b, unit(b, 'gunship'))).toContain('fire');
});

test('raiders go for whoever they can see, and mostly miss into smoke', () => {
  const b = fight();
  // 0.3 hits a visible target but not a smoked one
  const roll = () => 0.3;
  const open = resolveRound(b, { lead: { type: 'brace' } }, roll);
  expect(open.shots.filter((s) => s.from.startsWith('enemy')).every((s) => s.hit)).toBe(true);
  const hidden = resolveRound(
    { ...b, units: b.units.map((u) => (u.side === 'player' ? { ...u, smoke: 2 } : u)) },
    {},
    roll,
  );
  expect(hidden.shots.filter((s) => s.from.startsWith('enemy')).every((s) => !s.hit)).toBe(true);
});

test('you can still repair in smoke, and unused canisters are kept', () => {
  let b = fight();
  const s = game();
  b = resolveRound(
    { ...b, units: b.units.map((u) => (u.uid === 'lead' ? { ...u, hp: 10, smoke: 2 } : u)) },
    { lead: { type: 'kit' } },
    () => 0.99,
  );
  expect(unit(b, 'lead').hp).toBe(50);
  expect(applyBattleResult(s, { ...b, outcome: 'fled' }, { credits: 0, cargo: 0 }).vehicle.smoke).toBe(2);
});

test('every shot is recorded, and looks like what fired it', () => {
  const b = resolveRound(fight(), { lead: { type: 'fire', target: 'enemy-0' } }, hit);
  expect(b.shots[0]).toMatchObject({ from: 'lead', to: 'enemy-0', gun: 'Pulse Gun', role: 'lead', hit: true });
  expect(shotKind('Pulse Gun', 'lead')).toBe('pulse');
  expect(shotKind('Twin Autocannon', 'lead')).toBe('tracer');
  expect(shotKind('Arc Lance', 'guardian')).toBe('beam');
  expect(shotKind('LANCE GUNSHIP MK1', 'gunship')).toBe('rocket');
  expect(shotKind('BULWARK MK1', 'guardian')).toBe('shell');
  expect(shotKind('NIGHT FOX MK1', 'scout')).toBe('needle');
  expect(shotKind('Ash Vulture', 'bomber')).toBe('bomb');
  expect(shotKind('Hook', 'harpoon')).toBe('harpoon');
  expect(shotKind('Ash Vulture', 'gunship')).toBe('rocket');
});
