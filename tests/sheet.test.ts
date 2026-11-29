import { hasGlyph } from '../src/art/font';
import { buyEscort } from '../src/sim/caravan';
import type { CrewMember } from '../src/sim/crew';
import { fitPart } from '../src/sim/economy';
import { newGame, type GameState } from '../src/sim/game-state';
import { caravanSheet, vehicleSheet, type Sheet } from '../src/sim/sheet';

const ok = (r: { ok: boolean; state?: GameState }): GameState => {
  if (!r.ok || !r.state) throw new Error('expected an ok transaction');
  return r.state;
};
const hand = (patch: Partial<CrewMember>): CrewMember => ({
  id: 1, name: 'MARA VOSS', role: 'driver', skill: 2, trait: 'grump', health: 100, face: 1, post: 'lead', owed: 0, missed: 0, ...patch,
});
const stat = (sheet: Sheet, label: string) => sheet.stats.find((x) => x.label === label)!;

test('your rig sheet shows each stat and what makes it so', () => {
  let s = newGame(1);
  s = ok(fitPart({ ...s, vehicle: { ...s.vehicle, owned: ['engine-2'] } }, 'engine-2', 'engine', 0));
  s = { ...s, crew: [hand({})] };
  const sheet = vehicleSheet(s, 'lead');
  expect(sheet.title).toBe('YOUR RIG - SCOUT');
  expect(stat(sheet, 'SPEED')).toMatchObject({ value: '113', because: ['DUNE HAMMER 105', 'DRIVER MARA VOSS +8%'] });
  expect(stat(sheet, 'HULL').value).toBe('60/60');
  expect(stat(sheet, 'GUNS').because).toEqual(['PULSE GUN 8 DMG 80%']);
  for (const x of sheet.stats) {
    expect(x.bar).toBeGreaterThanOrEqual(0);
    expect(x.bar).toBeLessThanOrEqual(1);
  }
});

test('a gunner shows in the guns, and a hurt or unpaid one does not', () => {
  const s = { ...newGame(1), crew: [hand({ role: 'gunner' })] };
  expect(stat(vehicleSheet(s, 'lead'), 'GUNS').because).toContain('GUNNER MARA VOSS +16% DMG +8% ACC');
  for (const patch of [{ health: 10 }, { missed: 1 }]) {
    const off = { ...newGame(1), crew: [hand({ role: 'gunner', ...patch })] };
    expect(stat(vehicleSheet(off, 'lead'), 'GUNS').because).toEqual(['PULSE GUN 8 DMG 80%']);
  }
});

test('an escort sheet shows built-in gear, parts and why it is idle', () => {
  let s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'collector', 1));
  const id = s.caravan[0].id;
  expect(vehicleSheet(s, id).status).toBe('WORKING');
  expect(stat(vehicleSheet(s, id), 'SWEEP').value).toBe('8');
  s = { ...s, crew: [] };
  expect(vehicleSheet(s, id).status).toBe('NO FIT CREW: DOES NOTHING');
  s = { ...s, caravan: s.caravan.map((e) => ({ ...e, hp: 0 })) };
  expect(vehicleSheet(s, id).status).toBe('WRECKED: REPAIR IT');
});

test('the caravan sheet says what sets its speed and how far it sees', () => {
  let s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'scout', 1));
  s = { ...s, crew: [...s.crew, hand({ id: 9, role: 'comms' })] };
  const sheet = caravanSheet(s);
  expect(stat(sheet, 'SPEED')).toMatchObject({ value: '80', because: ['SET BY YOUR RIG, THE SLOWEST'] });
  expect(stat(sheet, 'DETECTION')).toMatchObject({ value: '1300', because: ['EYES 300', 'BEST RADAR +600 (YOUR RIG)', 'NIGHT FOX MK1 +400'] });
  expect(stat(sheet, 'FUEL').value).toBe('40/40');
  expect(stat(sheet, 'FUEL').because[0]).toMatch(/AT FULL THROTTLE/);
});

test('every word on a sheet can be drawn with the pixel font', () => {
  const s = ok(buyEscort({ ...newGame(1), credits: 99999 }, 'scout', 1));
  for (const sheet of [caravanSheet(s), vehicleSheet(s, 'lead'), vehicleSheet(s, s.caravan[0].id)]) {
    const words = [sheet.title, sheet.status, ...sheet.stats.flatMap((x) => [x.label, x.value, ...x.because])].join(' ');
    expect([...words].filter((ch) => !hasGlyph(ch))).toEqual([]);
  }
});
