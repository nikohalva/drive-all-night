import { sound } from '../audio/engine';
import Phaser from 'phaser';
import { drawText, textWidth } from '../art/font';
import { PAL } from '../art/palette';
import { BALANCE } from '../config/balance';
import { QUIT_AFTER } from '../config/crew';
import { CITY_BY_ID, START_CITY, type CityDef, type CityId } from '../config/cities';
import { VIEW } from '../config/view';
import { getState, setState } from '../game/session';
import { arrivalSteps, type ArrivalStep } from '../sim/arrival';
import { funds, payInCity } from '../sim/bank';
import { isCaptured, mineById } from '../sim/barons';
import { isFit, payWages, treatCrew, treatmentCost, wagesDue } from '../sim/crew';
import { sellCargo, type TxResult } from '../sim/economy';
import type { GameState } from '../sim/game-state';
import { damageCost, repairAll } from '../sim/repair';

const W = VIEW.W;
const H = VIEW.H;

/**
 * Shown on arrival: one decision at a time before the menu opens. A city buys your Particle X and
 * is payday; both cities and allied mines offer to repair the vehicles and treat the wounded.
 */
export class ArrivalScene extends Phaser.Scene {
  private city: CityDef = CITY_BY_ID[START_CITY];
  /** Set when arriving at an allied mine instead of a city. */
  private mineId: string | null = null;
  private steps: ArrivalStep[] = [];
  private choice = 0;
  private note = '';
  private canvas!: Phaser.Textures.CanvasTexture;

  constructor() {
    super('arrival');
  }

  init(data: { cityId?: CityId | null; mineId?: string | null }): void {
    this.city = CITY_BY_ID[data.cityId ?? START_CITY] ?? CITY_BY_ID[START_CITY];
    this.mineId = data.mineId ?? null;
  }

  create(): void {
    this.steps = arrivalSteps(getState(), this.mineId ? 'mine' : 'city');
    this.choice = 0;
    this.note = '';
    if (this.steps.length === 0) {
      this.enter();
      return;
    }
    if (this.textures.exists('arrival-ui')) this.textures.remove('arrival-ui');
    this.canvas = this.textures.createCanvas('arrival-ui', W, H) as Phaser.Textures.CanvasTexture;
    this.add.image(0, 0, 'arrival-ui').setOrigin(0, 0);

    const kb = this.input.keyboard;
    kb?.removeAllListeners();
    for (const key of ['UP', 'W', 'DOWN', 'S']) kb?.on(`keydown-${key}`, () => this.toggle());
    // no Esc: nothing here should be skipped by accident
    for (const key of ['ENTER', 'SPACE']) kb?.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && this.confirm());
    this.events.once('shutdown', () => kb?.removeAllListeners());
    this.render();
  }

  private toggle(): void {
    this.choice = 1 - this.choice;
    this.render();
  }

  /** A hull point's price here. */
  private get repairPrice(): number {
    return this.mineId ? BALANCE.REPAIR_COST_PER_HP : this.city.repairPrice;
  }

  /** A mine takes only the credits you carry; a city draws on the bank too. */
  private pay(tx: (s: GameState) => TxResult): TxResult {
    return this.mineId ? tx(getState()) : payInCity(getState(), tx);
  }

  private get purse(): number {
    return this.mineId ? getState().credits : funds(getState());
  }

  /** Do what was chosen. False keeps you on this step. */
  private act(step: ArrivalStep): boolean {
    const s = getState();
    if (step === 'sell') {
      const value = Math.floor(s.vehicle.cargo * this.city.sellPrice);
      return this.settle(sellCargo(s, this.city), `SOLD FOR ${value} CR`);
    }
    if (step === 'wages') {
      const r = this.pay(payWages);
      const left = r.ok ? wagesDue(r.state) : 0;
      return this.settle(r, left > 0 ? `PAID WHAT YOU COULD. ${left} CR STILL OWED` : 'THE CREW IS PAID');
    }
    if (step === 'repair') {
      const r = this.pay((x) => repairAll(x, this.repairPrice));
      const left = r.ok ? damageCost(r.state, this.repairPrice) : 0;
      return this.settle(r, left > 0 ? 'REPAIRED AS FAR AS YOUR CREDITS WENT' : 'THE VEHICLES ARE REPAIRED');
    }
    return this.settle(this.pay(treatCrew), 'THE CREW IS PATCHED UP');
  }

  private settle(r: TxResult, done: string): boolean {
    if (!r.ok) {
      this.note = 'YOU CANNOT AFFORD THAT. CHOOSE THE OTHER ANSWER';
      this.choice = 1;
      sound.play('deny');
      return false;
    }
    setState(r.state);
    this.note = done;
    sound.play('coin');
    return true;
  }

  private confirm(): void {
    this.note = '';
    if (this.choice === 0 && !this.act(this.steps[0])) {
      this.render();
      return;
    }
    this.steps.shift();
    this.choice = 0;
    if (this.steps.length === 0) this.enter();
    else this.render();
  }

  private enter(): void {
    if (this.mineId) this.scene.launch('baron', { mineId: this.mineId });
    else this.scene.launch('city', { cityId: this.city.id });
    this.scene.stop();
  }

  private render(): void {
    const s = getState();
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
    const option = (index: number, label: string, y: number): void => {
      const selected = this.choice === index;
      if (selected) {
        ctx.fillStyle = 'rgba(255,43,214,0.3)';
        ctx.fillRect(W / 2 - 130, y - 6, 260, 17);
      }
      centred(selected ? `> ${label} <` : label, y, selected ? PAL.white : '#8a7aaa');
    };

    const mine = this.mineId ? mineById(s.seed, this.mineId) : undefined;
    if (mine) {
      centred(isCaptured(s, mine.id) ? 'WELCOME TO YOUR MINE' : `WELCOME, ALLY OF THE ${mine.clan}`, 30, '#c050ff', 3);
      centred(`CREDITS ${Math.floor(s.credits)}`, 62, PAL.amber);
    } else {
      centred(`WELCOME TO ${this.city.name}`, 30, this.city.color, 3);
      centred(`CREDITS ${Math.floor(s.credits)}   BANK ${Math.floor(s.bank)}`, 62, PAL.amber);
    }
    if (this.note) centred(this.note, 76, PAL.cyanPale);

    const step = this.steps[0];
    if (step === 'sell') {
      const value = Math.floor(s.vehicle.cargo * this.city.sellPrice);
      centred('YOUR PARTICLE X', 104, PAL.pink, 2);
      centred(`${s.vehicle.cargo.toFixed(1)} X AT ${this.city.sellPrice} CR EACH`, 128, PAL.white);
      if (s.debt > 0) centred(`DEBT ${Math.floor(s.debt)} CR IS PAID FIRST`, 140, PAL.red);
      option(0, `SELL IT ALL FOR ${value} CR`, 180);
      option(1, 'KEEP IT', 202);
    } else if (step === 'wages') {
      centred('PAYDAY', 104, PAL.pink, 2);
      const owed = s.crew.filter((m) => Math.floor(m.owed) > 0);
      owed.slice(0, 10).forEach((m, i) => {
        const warn = m.missed + 1 >= QUIT_AFTER;
        centred(`${m.name}  ${Math.floor(m.owed)} CR${warn ? '  QUITS IF UNPAID' : ''}`, 126 + i * 9, warn ? PAL.red : PAL.white);
      });
      if (owed.length > 10) centred(`AND ${owed.length - 10} MORE`, 216, '#8a7aaa');
      option(0, `PAY THE CREW ${wagesDue(s)} CR`, 238);
      option(1, "DON'T PAY", 260);
      centred('UNPAID CREW GIVE NO BONUS. TWICE IN A ROW AND THEY QUIT', 284, PAL.amber);
      if (this.purse < wagesDue(s)) centred('YOU CANNOT PAY EVERYONE: THE LONGEST UNPAID COME FIRST', 296, PAL.red);
    } else if (step === 'repair') {
      const cost = damageCost(s, this.repairPrice);
      centred('DAMAGE', 104, PAL.pink, 2);
      centred('YOUR VEHICLES ARE KNOCKED ABOUT', 128, PAL.white);
      if (this.purse < cost) centred('NOT ENOUGH FOR ALL OF IT: YOUR RIG COMES FIRST', 140, PAL.red);
      option(0, `REPAIR EVERYTHING ${cost} CR`, 180);
      option(1, 'LEAVE IT', 202);
    } else {
      const wounded = s.crew.filter((m) => m.health < 100);
      centred('THE WOUNDED', 104, PAL.pink, 2);
      wounded.slice(0, 8).forEach((m, i) =>
        centred(`${m.name}  ${Math.floor(m.health)}%${isFit(m) ? '' : '  CANNOT WORK'}`, 126 + i * 9, isFit(m) ? PAL.white : PAL.red),
      );
      option(0, `TREAT THEM ${treatmentCost(s)} CR`, 238);
      option(1, 'NOT NOW', 260);
    }
    centred('UP/DOWN: CHOOSE   ENTER: CONFIRM', H - 16, '#6a5a8a');
    this.canvas.refresh();
  }
}
