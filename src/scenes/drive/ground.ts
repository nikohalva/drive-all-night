import Phaser from 'phaser';
import { CHUNK } from '../../art/painters';
import { ensureChunk, releaseChunk } from '../../art/textures';
import { VIEW } from '../../config/view';

interface ChunkRange {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Chunks overlapping a view of this size with its top-left corner there, grown by `pad` chunks. */
function rangeFor(scrollX: number, scrollY: number, pad: number, w: number, h: number): ChunkRange {
  return {
    x0: Math.floor(scrollX / CHUNK) - pad,
    x1: Math.floor((scrollX + w) / CHUNK) + pad,
    y0: Math.floor(scrollY / CHUNK) - pad,
    y1: Math.floor((scrollY + h) / CHUNK) + pad,
  };
}

const inside = (r: ChunkRange, cx: number, cy: number): boolean =>
  cx >= r.x0 && cx <= r.x1 && cy >= r.y0 && cy <= r.y1;

/**
 * Keeps ground chunks under the camera. Chunks in view are built at once; the ring
 * just outside is prefetched one chunk per frame, so crossing a chunk never hitches.
 */
export class GroundLayer {
  private readonly images = new Map<string, { image: Phaser.GameObjects.Image; texture: string }>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly seed: number,
  ) {}

  private ensure(cx: number, cy: number): void {
    const key = `${cx},${cy}`;
    if (this.images.has(key)) return;
    const tex = ensureChunk(this.scene, this.seed, cx, cy);
    this.images.set(key, {
      image: this.scene.add.image(cx * CHUNK, cy * CHUNK, tex).setOrigin(0, 0).setDepth(0),
      texture: tex,
    });
  }

  /** Build everything needed to draw a frame with the camera at (scrollX, scrollY). */
  prime(scrollX: number, scrollY: number, w: number = VIEW.W, h: number = VIEW.H): void {
    const view = rangeFor(scrollX, scrollY, 0, w, h);
    for (let cy = view.y0; cy <= view.y1; cy++) for (let cx = view.x0; cx <= view.x1; cx++) this.ensure(cx, cy);
  }

  update(scrollX: number, scrollY: number, w: number, h: number): void {
    this.prime(scrollX, scrollY, w, h);

    // prefetch the ring just outside the view, one chunk per frame
    const ring = rangeFor(scrollX, scrollY, 1, w, h);
    outer: for (let cy = ring.y0; cy <= ring.y1; cy++) {
      for (let cx = ring.x0; cx <= ring.x1; cx++) {
        if (!this.images.has(`${cx},${cy}`)) {
          this.ensure(cx, cy);
          break outer;
        }
      }
    }

    const keep = rangeFor(scrollX, scrollY, 2, w, h);
    for (const [key, entry] of this.images) {
      const [cx, cy] = key.split(',').map(Number);
      if (!inside(keep, cx, cy)) {
        entry.image.destroy();
        releaseChunk(entry.texture);
        this.images.delete(key);
      }
    }
  }
}
