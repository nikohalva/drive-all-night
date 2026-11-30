import Phaser from 'phaser';
import { sound } from '../audio/engine';
import { drawText, textWidth } from '../art/font';
import { PAL } from '../art/palette';
import { PARTS } from '../config/catalog';
import { CITY_BY_ID, START_CITY, type CityId } from '../config/cities';
import { HOME_GARAGE } from '../config/holdings';
import { VIEW } from '../config/view';
import { getState, setState } from '../game/session';
import { escortStats, partValue, vehicleResale } from '../sim/escort-stats';
import { hasGarage } from '../sim/garage';
import { bodyValue, findVehicle, sellVehicle, vehicleParts, type VehiclePlace } from '../sim/sell-vehicle';

const W = VIEW.W;
const H = VIEW.H;

interface Option {
  label: string;
  /** Null cancels. */
  withParts: boolean | null;
}

/** "Sell this vehicle?": shows the parts on it and what they are worth, and asks about them. */
export class SellScene extends Phaser.Scene {
  private city: CityId = START_CITY;
  private vehicle = 0;
  private from: VehiclePlace = 'caravan';
  private options: Option[] = [];
  private choice = 0;
  private canvas!: Phaser.Textures.CanvasTexture;

  constructor() {
    super('sell');
  }

  init(data: { cityId: CityId; id: number; from: VehiclePlace }): void {
    this.city = data.cityId;
    this.vehicle = data.id;
    this.from = data.from;
  }

  create(): void {
    const e = findVehicle(getState(), this.city, this.vehicle, this.from);
    if (!e) {
      this.close('');
      return;
    }
    const cancel: Option = { label: 'CANCEL', withParts: null };
    this.options = vehicleParts(e).length
      ? [
          { label: `SELL VEHICLE AND PARTS  +${vehicleResale(e)} CR`, withParts: true },
          { label: `SELL VEHICLE, KEEP PARTS  +${bodyValue(e)} CR`, withParts: false },
          cancel,
        ]
      : [{ label: `SELL VEHICLE  +${bodyValue(e)} CR`, withParts: true }, cancel];
    // cancelling is the default: a sale cannot be undone
    this.choice = this.options.length - 1;

    if (this.textures.exists('sell-ui')) this.textures.remove('sell-ui');
    this.canvas = this.textures.createCanvas('sell-ui', W, H) as Phaser.Textures.CanvasTexture;
    this.add.image(0, 0, 'sell-ui').setOrigin(0, 0);
    const kb = this.input.keyboard;
    kb?.removeAllListeners();
    for (const key of ['UP', 'W']) kb?.on(`keydown-${key}`, () => this.move(-1));
    for (const key of ['DOWN', 'S']) kb?.on(`keydown-${key}`, () => this.move(1));
    for (const key of ['ENTER', 'SPACE']) kb?.on(`keydown-${key}`, (ev: KeyboardEvent) => !ev.repeat && this.confirm());
    kb?.on('keydown-ESC', () => this.close(''));
    this.events.once('shutdown', () => kb?.removeAllListeners());
    this.render();
  }

  private move(step: number): void {
    this.choice = (this.choice + step + this.options.length) % this.options.length;
    this.render();
  }

  private confirm(): void {
    const { withParts } = this.options[this.choice];
    const e = findVehicle(getState(), this.city, this.vehicle, this.from);
    if (withParts === null || !e) {
      this.close('');
      return;
    }
    const name = escortStats(e).name;
    const result = sellVehicle(getState(), this.city, this.vehicle, this.from, withParts);
    if (result.ok) {
      setState(result.state);
      sound.play('coin');
    }
    this.close(result.ok ? `SOLD ${name}` : '');
  }

  private close(message: string): void {
    this.scene.stop();
    this.scene.get('city').events.emit('crew-done', message);
  }

  private render(): void {
    const s = getState();
    const e = findVehicle(s, this.city, this.vehicle, this.from);
    if (!e) return;
    const ctx = this.canvas.getContext();
    ctx.fillStyle = '#07030c';
    ctx.fillRect(0, 0, W, H);
    const centred = (str: string, y: number, color: string, scale = 1): void => {
      ctx.save();
      ctx.translate(Math.round((W - textWidth(str) * scale) / 2), y);
      ctx.scale(scale, scale);
      drawText(ctx, str, 0, 0, color, scale > 1 ? `${color}55` : undefined);
      ctx.restore();
    };
    const stats = escortStats(e);
    centred(`SELL ${stats.name}?`, 24, PAL.pink, 3);
    centred(`HULL ${Math.ceil(e.hp)}/${stats.hp}   VEHICLE ALONE ${bodyValue(e)} CR`, 52, PAL.white);

    const parts = vehicleParts(e);
    if (parts.length === 0) {
      centred('NO PARTS FITTED', 76, '#8a7aaa');
    } else {
      centred('PARTS ON IT', 72, PAL.amber);
      parts.slice(0, 14).forEach((id, i) =>
        centred(`${PARTS[id].name.toUpperCase()}  ${partValue(id)} CR`, 86 + i * 9, PAL.cyanPale),
      );
      const total = parts.reduce((n, id) => n + partValue(id), 0);
      centred(`PARTS TOGETHER ${total} CR`, 90 + Math.min(parts.length, 14) * 9, PAL.amber);
      const stashAt = hasGarage(s, this.city) ? this.city : HOME_GARAGE;
      centred(`KEPT PARTS GO TO YOUR STASH AT ${CITY_BY_ID[stashAt].name}`, 238, '#8a7aaa');
    }

    this.options.forEach((option, i) => {
      const y = 262 + i * 22;
      const selected = i === this.choice;
      if (selected) {
        ctx.fillStyle = 'rgba(255,43,214,0.3)';
        ctx.fillRect(W / 2 - 140, y - 6, 280, 17);
      }
      centred(selected ? `> ${option.label} <` : option.label, y, selected ? PAL.white : '#8a7aaa');
    });
    centred('UP/DOWN: CHOOSE   ENTER: CONFIRM   ESC: CANCEL', H - 16, '#6a5a8a');
    this.canvas.refresh();
  }
}
