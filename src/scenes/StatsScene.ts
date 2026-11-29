import Phaser from 'phaser';
import { drawText, textWidth } from '../art/font';
import { PAL } from '../art/palette';
import { ensureCaravanTextures, ensureRigTextures } from '../art/textures';
import { VIEW } from '../config/view';
import { getState } from '../game/session';
import { sheetFor, sheetPosts } from '../sim/sheet';

const W = VIEW.W;
const H = VIEW.H;
const TOP = 62;
const BAR_X = 150;
const BAR_W = 120;
const WHY_X = BAR_X + BAR_W + 12;

/** Character sheets for the caravan and each vehicle. V opens it; the clock is stopped. */
export class StatsScene extends Phaser.Scene {
  private from: 'drive' | 'city' = 'drive';
  private page = 0;
  private canvas!: Phaser.Textures.CanvasTexture;
  private picture: Phaser.GameObjects.Image | null = null;

  constructor() {
    super('stats');
  }

  init(data: { from?: 'drive' | 'city' }): void {
    this.from = data.from ?? 'drive';
  }

  create(): void {
    this.page = 0;
    this.picture = null;
    if (this.textures.exists('stats-ui')) this.textures.remove('stats-ui');
    this.canvas = this.textures.createCanvas('stats-ui', W, H) as Phaser.Textures.CanvasTexture;
    this.add.image(0, 0, 'stats-ui').setOrigin(0, 0);
    const kb = this.input.keyboard;
    kb?.removeAllListeners();
    for (const key of ['LEFT', 'A']) kb?.on(`keydown-${key}`, () => this.turn(-1));
    for (const key of ['RIGHT', 'D']) kb?.on(`keydown-${key}`, () => this.turn(1));
    for (const key of ['V', 'ESC']) kb?.on(`keydown-${key}`, () => this.close());
    this.events.once('shutdown', () => kb?.removeAllListeners());
    this.render();
  }

  private turn(step: number): void {
    const n = sheetPosts(getState()).length;
    this.page = (this.page + step + n) % n;
    this.render();
  }

  private close(): void {
    this.scene.stop();
    this.scene.get(this.from).events.emit('crew-done');
  }

  private render(): void {
    const s = getState();
    const posts = sheetPosts(s);
    const post = posts[this.page];
    const sheet = sheetFor(s, post);
    const ctx = this.canvas.getContext();
    ctx.fillStyle = '#07030c';
    ctx.fillRect(0, 0, W, H);
    const text = (str: string, x: number, y: number, color: string, scale = 1): void => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      drawText(ctx, str, 0, 0, color, scale > 1 ? `${color}55` : undefined);
      ctx.restore();
    };

    text(sheet.title, 10, 10, PAL.pink, 2);
    text(sheet.status, 10, 30, sheet.status.startsWith('WORKING') || post === 'caravan' ? PAL.cyanPale : PAL.red);
    const help = `${this.page + 1}/${posts.length}   LEFT/RIGHT: NEXT VEHICLE   V: CLOSE`;
    text(help, W - textWidth(help) - 10, H - 12, '#6a5a8a');

    let y = TOP;
    for (const stat of sheet.stats) {
      if (y > H - 34) break;
      text(stat.label, 10, y, PAL.amber);
      text(stat.value, 76, y, PAL.white);
      ctx.fillStyle = '#2a1a40';
      ctx.fillRect(BAR_X, y, BAR_W, 5);
      ctx.fillStyle = stat.bar > 0.66 ? PAL.cyan : stat.bar > 0.33 ? PAL.amber : PAL.pink;
      ctx.fillRect(BAR_X, y, Math.round(BAR_W * stat.bar), 5);
      const why = stat.because.slice(0, 6);
      why.forEach((line, i) => text(line, WHY_X, y + i * 8, '#b8a8d8'));
      y += Math.max(14, why.length * 8 + 6);
    }
    this.canvas.refresh();

    this.picture?.destroy();
    this.picture = null;
    if (post !== 'caravan') {
      const e = s.caravan.find((x) => x.id === post);
      const key = e ? ensureCaravanTextures(this, e)[0] : ensureRigTextures(this, s.vehicle)[0];
      this.picture = this.add.image(W - 60, 36, key).setRotation(Math.PI / 2);
    }
  }
}
