import { HULLS } from '../src/config/catalog';
import { escortDef } from '../src/config/escorts';
import { buyHull } from '../src/sim/economy';
import { newGame, type GameState } from '../src/sim/game-state';
import { vehicleSheet } from '../src/sim/sheet';
import { shopRows } from '../src/sim/shop';
import { vehicleStats, type VehicleState } from '../src/sim/vehicle';

const rig = (hullId: 'scout' | 'hauler' | 'juggernaut', engine = 'engine-1'): VehicleState => {
  const v = newGame(1).vehicle;
  return { ...v, hullId, fitted: { ...v.fitted, engine: [engine] } };
};
const speed = (...args: Parameters<typeof rig>) => vehicleStats(rig(...args)).topSpeed;

test('with the same engine, a bigger rig is slower and less nimble', () => {
  expect([speed('scout'), speed('hauler'), speed('juggernaut')]).toEqual([80, 68, 56]);
  expect(vehicleStats(rig('juggernaut')).accel).toBeLessThan(vehicleStats(rig('hauler')).accel);
  expect(vehicleStats(rig('hauler')).accel).toBeLessThan(vehicleStats(rig('scout')).accel);
});

test('better engines still make every rig faster', () => {
  expect([speed('hauler', 'engine-2'), speed('hauler', 'engine-3')]).toEqual([89, 111]);
  expect(speed('juggernaut', 'engine-3')).toBe(91);
});

test('a hauler on a basic engine is slower than every small escort', () => {
  for (const kind of ['collector', 'gunship', 'guardian', 'scout', 'tanker', 'medic'] as const) {
    expect(speed('hauler')).toBeLessThan(escortDef(kind, 1).speed);
  }
});

test('even the heaviest rig on a basic engine can outpace the sunrise', () => {
  expect(speed('juggernaut')).toBeGreaterThan(36 * 1.4);
});

test('the sheet and the shop say that weight slows you', () => {
  const s: GameState = { ...newGame(1), vehicle: rig('hauler') };
  expect(vehicleSheet(s, 'lead').stats[0]).toMatchObject({ label: 'SPEED', value: '68' });
  expect(vehicleSheet(s, 'lead').stats[0].because).toEqual(['SAND RUNNER 80', 'HAULER WEIGHT -15%']);
  expect(shopRows(newGame(1)).find((r) => r.id === 'hauler')!.summary).toContain('SPEED -15%');
  expect(shopRows(newGame(1)).find((r) => r.id === 'juggernaut')!.summary).toContain('SPEED -30%');
  expect(HULLS.scout.speedFactor).toBe(1);
  expect(buyHull).toBeDefined();
});
