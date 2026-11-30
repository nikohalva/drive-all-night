import Phaser from 'phaser';
import { shotKind, type Shot, type ShotKind } from '../../sim/shots';

/** Milliseconds between one shot and the next, and how long each takes to arrive. */
const STAGGER = 110;
const FLIGHT = 280;

type Point = { x: number; y: number };

interface Look {
  color: number;
  /** Draw the projectile at progress `t` (0 to 1) of its way from `a` to `b`. */
  draw(g: Phaser.GameObjects.Graphics, a: Point, b: Point, t: number, color: number): void;
}

const at = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** A line behind the head of the shot, `length` as a share of the whole flight. */
function streak(g: Phaser.GameObjects.Graphics, a: Point, b: Point, t: number, color: number, width: number, length: number): void {
  const head = at(a, b, t);
  const tail = at(a, b, Math.max(0, t - length));
  g.lineStyle(width, color, 1).lineBetween(tail.x, tail.y, head.x, head.y);
}

const LOOKS: Record<ShotKind, Look> = {
  pulse: {
    color: 0x3ef0ff,
    draw: (g, a, b, t, c) => {
      const p = at(a, b, t);
      g.fillStyle(c, 0.35).fillCircle(p.x, p.y, 6);
      g.fillStyle(0xffffff, 1).fillCircle(p.x, p.y, 2.5);
    },
  },
  tracer: {
    color: 0xffd23f,
    draw: (g, a, b, t, c) => {
      for (const [dy, lag] of [[-4, 0], [4, 0.14]]) {
        const u = Math.max(0, t - lag);
        streak(g, { x: a.x, y: a.y + dy }, { x: b.x, y: b.y + dy }, u, c, 2, 0.08);
      }
    },
  },
  beam: {
    color: 0xa8c8ff,
    draw: (g, a, b, t, c) => {
      // a jagged arc that crackles for the whole flight time
      let last = a;
      for (let i = 1; i <= 8; i++) {
        const p = at(a, b, i / 8);
        const next = i === 8 ? b : { x: p.x, y: p.y + Math.sin(i * 7 + t * 40) * 6 };
        g.lineStyle(4, c, 0.4 * (1 - t)).lineBetween(last.x, last.y, next.x, next.y);
        g.lineStyle(1, 0xffffff, 1 - t * 0.7).lineBetween(last.x, last.y, next.x, next.y);
        last = next;
      }
    },
  },
  rocket: {
    color: 0xff8a3d,
    draw: (g, a, b, t, c) => {
      streak(g, a, b, t, 0x8a7aaa, 2, 0.3);
      const p = at(a, b, t);
      g.fillStyle(c, 1).fillRect(p.x - 4, p.y - 2, 8, 4);
      g.fillStyle(0xfff3b0, 1).fillRect(p.x - 1, p.y - 1, 3, 2);
    },
  },
  shell: {
    color: 0xd8d8e8,
    draw: (g, a, b, t, c) => {
      const p = at(a, b, t);
      g.fillStyle(c, 1).fillCircle(p.x, p.y, 4);
      streak(g, a, b, t, 0xff8a3d, 3, 0.1);
    },
  },
  needle: {
    color: 0x7dff3a,
    draw: (g, a, b, t, c) => streak(g, a, b, t, c, 1, 0.22),
  },
  bomb: {
    color: 0xff4f6e,
    draw: (g, a, b, t, c) => {
      const p = at(a, b, t);
      const y = p.y - Math.sin(t * Math.PI) * 46; // lobbed
      g.fillStyle(0x1c1828, 1).fillCircle(p.x, y, 5);
      g.fillStyle(c, 1).fillCircle(p.x, y, 2.5);
    },
  },
  harpoon: {
    color: 0xc8c8d8,
    draw: (g, a, b, t, c) => {
      const p = at(a, b, t);
      g.lineStyle(1, 0x8a7aaa, 1).lineBetween(a.x, a.y, p.x, p.y);
      g.fillStyle(c, 1).fillTriangle(p.x, p.y - 4, p.x, p.y + 4, p.x + (b.x > a.x ? 8 : -8), p.y);
    },
  },
  plasma: {
    color: 0x7dff3a,
    draw: (g, a, b, t, c) => {
      const p = at(a, b, t);
      g.fillStyle(c, 0.3).fillCircle(p.x, p.y, 7);
      g.fillStyle(c, 1).fillCircle(p.x, p.y, 3);
    },
  },
};

/** How long a round's shots take to play out. */
export const shotsDuration = (count: number): number => (count === 0 ? 0 : (count - 1) * STAGGER + FLIGHT + 120);

/**
 * Fly this round's shots one after another. `position` says where a unit stands; a miss sails
 * past, a hit bursts on arrival.
 */
export function playShots(scene: Phaser.Scene, shots: readonly Shot[], position: (uid: string) => Point | null): void {
  shots.forEach((shot, i) => {
    const from = position(shot.from);
    const target = position(shot.to);
    if (!from || !target) return;
    const forward = Math.sign(target.x - from.x) || 1;
    const a = { x: from.x + forward * 18, y: from.y };
    const b = shot.hit ? target : { x: target.x + forward * 40, y: target.y - 22 };
    const look = LOOKS[shotKind(shot.gun, shot.role)];
    const g = scene.add.graphics().setDepth(15);
    const state = { t: 0 };
    scene.tweens.add({
      targets: state,
      t: 1,
      delay: i * STAGGER,
      duration: FLIGHT,
      onUpdate: () => {
        g.clear();
        look.draw(g, a, b, state.t, look.color);
      },
      onComplete: () => {
        g.clear();
        if (!shot.hit) {
          g.destroy();
          return;
        }
        g.fillStyle(0xfff3b0, 0.9).fillCircle(b.x, b.y, 8);
        g.fillStyle(look.color, 0.7).fillCircle(b.x, b.y, 13);
        scene.time.delayedCall(90, () => g.destroy());
      },
    });
  });
}
