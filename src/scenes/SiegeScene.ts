import Phaser from 'phaser';
import { sound } from '../audio/engine';
import { drawText, textWidth } from '../art/font';
import { PAL } from '../art/palette';
import { VIEW } from '../config/view';
import { getState } from '../game/session';
import { allyCount, MINE_COUNT, mineById, siegeReady, strongholdId } from '../sim/barons';

const W = VIEW.W;
const H = VIEW.H;

/** At the stronghold's gate: attack with your allies, if you have all of them, or turn back. */
export class SiegeScene extends Phaser.Scene {
  private choice = 0;
  private canvas!: Phaser.Textures.CanvasTexture;

  constructor() {
    super('siege');
  }

  create(): void {
    // turning back is the default: nobody should start this by accident
    this.choice = 1;
    if (this.textures.exists('siege-ui')) this.textures.remove('siege-ui');
    this.canvas = this.textures.createCanvas('siege-ui', W, H) as Phaser.Textures.CanvasTexture;
    this.add.image(0, 0, 'siege-ui').setOrigin(0, 0);
    const kb = this.input.keyboard;
    kb?.removeAllListeners();
    for (const key of ['UP', 'W', 'DOWN', 'S']) kb?.on(`keydown-${key}`, () => this.toggle());
    for (const key of ['ENTER', 'SPACE']) kb?.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && this.confirm());
    kb?.on('keydown-ESC', () => this.close(false));
    this.events.once('shutdown', () => kb?.removeAllListeners());
    this.render();
  }

  private toggle(): void {
    if (!siegeReady(getState())) return;
    this.choice = 1 - this.choice;
    this.render();
  }

  private confirm(): void {
    this.close(siegeReady(getState()) && this.choice === 0);
  }

  private close(attack: boolean): void {
    if (attack) sound.play('alarm');
    this.scene.stop();
    this.scene.get('drive').events.emit('siege-done', attack);
  }

  private render(): void {
    const s = getState();
    const ready = siegeReady(s);
    const hold = mineById(s.seed, strongholdId(s.seed));
    const ctx = this.canvas.getContext();
    ctx.fillStyle = '#0a0208';
    ctx.fillRect(0, 0, W, H);
    const centred = (str: string, y: number, color: string, scale = 1): void => {
      ctx.save();
      ctx.translate(Math.round((W - textWidth(str) * scale) / 2), y);
      ctx.scale(scale, scale);
      drawText(ctx, str, 0, 0, color, scale > 1 ? `${color}55` : undefined);
      ctx.restore();
    };
    centred('THE STRONGHOLD', 50, PAL.red, 4);
    centred(`${hold?.baron ?? ''} AND THE ${hold?.clan ?? ''}`, 86, PAL.white, 2);
    centred('THE GATES WILL NOT OPEN TO YOU. IT CAN ONLY BE TAKEN.', 118, '#c8b8e8');
    centred(`MINES SWORN TO YOU: ${allyCount(s)} / ${MINE_COUNT - 1}`, 140, ready ? PAL.cyan : PAL.amber, 2);

    const option = (index: number, label: string, y: number): void => {
      const selected = this.choice === index;
      if (selected) {
        ctx.fillStyle = 'rgba(255,48,48,0.3)';
        ctx.fillRect(W / 2 - 130, y - 6, 260, 17);
      }
      centred(selected ? `> ${label} <` : label, y, selected ? PAL.white : '#8a7aaa');
    };
    if (ready) {
      centred('YOUR ALLIES WILL RIDE WITH YOU. LOSE, AND YOU LOSE WHAT YOU CARRY.', 172, PAL.amber);
      option(0, 'ATTACK', 200);
      option(1, 'TURN BACK', 222);
    } else {
      centred('SWEAR AN ALLIANCE WITH EVERY OTHER MINE BEFORE YOU TRY.', 172, PAL.amber);
      option(1, 'TURN BACK', 222);
    }
    centred('UP/DOWN: CHOOSE   ENTER: CONFIRM', H - 16, '#6a5a8a');
    this.canvas.refresh();
  }
}
