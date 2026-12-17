import { expect, it } from 'vitest';
import { PerformanceMeter } from '../../src/platform/performance';

it('calcule les mesures à partir des intervalles réels avec un historique borné', () => {
  const meter = new PerformanceMeter();
  for (let i = 0; i < 1000; i++) meter.frame(1000 / 60);
  meter.frame(50);
  meter.frame(NaN);
  meter.frame(0);
  const snapshot = meter.snapshot();
  expect(snapshot.sampleCount).toBe(600);
  expect(snapshot.frames).toBe(1001);
  expect(snapshot.fps).toBeGreaterThan(59);
  expect(snapshot.p95).toBeCloseTo(1000 / 60);
  expect(snapshot.slowFrames).toBe(1);
  expect(snapshot.longestFrame).toBe(50);
});
it('réinitialise la session et les durées de navigation', () => {
  const meter = new PerformanceMeter();
  meter.frame(20);
  meter.navigation(4);
  meter.navigation(2);
  expect(meter.snapshot()).toMatchObject({ searches: 2, navigationLast: 2, navigationMax: 4 });
  meter.reset();
  expect(meter.snapshot()).toMatchObject({ frames: 0, sampleCount: 0, searches: 0, activeSeconds: 0, navigationMax: 0, fps: 0 });
});
