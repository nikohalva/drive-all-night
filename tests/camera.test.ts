import { VIEW } from '../src/config/view';
import { easeZoom, viewRect, ZOOM, zoomFor } from '../src/sim/camera';

test('standing still the view is close; at speed it pulls back', () => {
  expect(zoomFor(0, 80)).toBe(1);
  expect(zoomFor(80, 80)).toBeCloseTo(ZOOM.OUT);
  expect(zoomFor(200, 80)).toBeCloseTo(ZOOM.OUT);
  expect(zoomFor(40, 80)).toBeLessThan(1);
  expect(zoomFor(40, 80)).toBeGreaterThan(ZOOM.OUT);
  expect(zoomFor(10, 0)).toBe(1);
});

test('the zoom glides toward its target without overshooting', () => {
  let z = 1;
  for (let i = 0; i < 10; i++) {
    const next = easeZoom(z, ZOOM.OUT, 0.1);
    expect(next).toBeLessThan(z);
    expect(next).toBeGreaterThanOrEqual(ZOOM.OUT);
    z = next;
  }
  expect(easeZoom(z, ZOOM.OUT, 100)).toBeCloseTo(ZOOM.OUT);
  expect(easeZoom(0.9, 0.9, 1)).toBe(0.9);
  expect(easeZoom(0.9, 1, 0)).toBe(0.9);
});

test('the rig stays at the same spot on screen at any zoom', () => {
  const rig = { x: 2000, y: 5000 };
  const at = { x: VIEW.W / 2, y: 259 };
  for (const z of [1, 0.85, ZOOM.OUT]) {
    const view = viewRect(rig, at, z);
    expect((rig.x - view.x) * z).toBeCloseTo(at.x);
    expect((rig.y - view.y) * z).toBeCloseTo(at.y);
    expect(view.w).toBeCloseTo(VIEW.W / z);
    expect(view.h).toBeCloseTo(VIEW.H / z);
  }
});
