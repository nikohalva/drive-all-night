import { VIEW } from '../src/config/view';
import { BLIP_AREA, blipsFor } from '../src/sim/blips';
import { RIG_SCREEN } from '../src/sim/camera';

const rig = { x: 1000, y: 5000 };
const view = { x: rig.x - VIEW.W / 2, y: rig.y - RIG_SCREEN.y };
const foe = (x: number, y: number) => ({ x, y, faction: 'pirates' as const });

test('the rig rides near the middle of the screen, a little low', () => {
  expect(RIG_SCREEN.x).toBe(VIEW.W / 2);
  expect(RIG_SCREEN.y / VIEW.H).toBeGreaterThanOrEqual(0.55);
  expect(RIG_SCREEN.y / VIEW.H).toBeLessThanOrEqual(0.62);
});

test('a raider on screen is marked where it is', () => {
  const [b] = blipsFor([foe(rig.x + 100, rig.y)], rig, view, 1, 700);
  expect(b).toMatchObject({ x: VIEW.W / 2 + 100, y: RIG_SCREEN.y, onScreen: true, distance: 100 });
});

test('the camera zoom moves the marker with the raider', () => {
  const zoomed = { x: rig.x - VIEW.W / 2 / 0.7, y: rig.y - RIG_SCREEN.y / 0.7 };
  const [b] = blipsFor([foe(rig.x + 100, rig.y)], rig, zoomed, 0.7, 700);
  expect(b.x).toBeCloseTo(VIEW.W / 2 + 70);
});

test('a raider off screen is pinned to the edge, pointing its way', () => {
  const [right] = blipsFor([foe(rig.x + 600, rig.y)], rig, view, 1, 700);
  expect(right.onScreen).toBe(false);
  expect(right.x).toBe(BLIP_AREA.right);
  expect(right.angle).toBeCloseTo(0);
  const [below] = blipsFor([foe(rig.x, rig.y + 500)], rig, view, 1, 700);
  expect(below.y).toBe(BLIP_AREA.bottom);
  expect(below.angle).toBeCloseTo(Math.PI / 2);
});

test('raiders beyond what you can detect do not show', () => {
  expect(blipsFor([foe(rig.x + 800, rig.y)], rig, view, 1, 700)).toEqual([]);
  expect(blipsFor([foe(rig.x + 800, rig.y)], rig, view, 1, 900)).toHaveLength(1);
});
