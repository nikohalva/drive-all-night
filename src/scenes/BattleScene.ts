import { sound } from '../audio/engine';
import Phaser from 'phaser';
import { drawText, textWidth } from '../art/font';
import { PAL } from '../art/palette';
import { rigLayout } from '../art/painters';
import { ensureCaravanTextures, ensureEnemyTexture, ensureRigTextures } from '../art/textures';
import { VIEW } from '../config/view';
import { getState, setState } from '../game/session';
import {
  applyBattleResult,
  autoOrders,
  battleLoot,
  isAlive,
  living,
  ordersFor,
  currentUnit,
  spottedNow,
  startBattle,
  startRound,
  takeTurn,
  targetsFor,
  type BattleState,
  type Order,
  type OrderType,
  type Unit,
} from '../sim/battle';
import { COLUMN_X, unitSpot } from '../sim/battle-layout';
import { applyInjuries, grantXp, levelUps } from '../sim/crew';
import { CREW_XP } from '../config/crew';
import type { Pirate } from '../sim/pirates';
import { playShots, shotsDuration } from './battle/projectiles';
import { applySalvage } from '../sim/salvage';
import { makeRng, randomSeed } from '../sim/rng';

const W = VIEW.W;
const H = VIEW.H;
const PANEL_Y = H - 88;
/** How long a turn is left on screen, and the pause before a raider moves. */
const TURN_PAUSE_MS = 450;
const ENEMY_PAUSE_MS = 350;
/** Entries of the turn order shown at once. */
const ORDER_ROWS = 8;
const RESULT_MS = 1600;

const ORDER_LABEL: Record<OrderType, string> = {
  fire: 'FIRE',
  guard: 'GUARD AN ALLY',
  repair: 'REPAIR AN ALLY',
  spot: 'SPOT TARGETS',
  brace: 'BRACE',
  move: 'SWAP ROW',
  kit: 'USE REPAIR KIT',
  smoke: 'SMOKE SCREEN',
  flee: 'FLEE (WHOLE CARAVAN)',
};

export interface BattleData {
  enemies: Pirate[];
  allies?: Pirate[];
  /** A second wave that takes the field when the first is beaten. */
  reserve?: Pirate[];
  /** The clan whose riders these allies are. */
  allyClan?: string;
  /** The stronghold: losing it ends the game. */
  finalStand?: boolean;
  /** A line for the log as the fight starts. */
  news?: string;
}

type Phase = 'order' | 'target' | 'resolving' | 'over';

/** Tactical turn-based fight: everyone acts in speed order, yours and theirs mixed. */
export class BattleScene extends Phaser.Scene {
  private enemies0: Pirate[] = [];
  private allies0: Pirate[] = [];
  private reserve0: Pirate[] = [];
  private allyClan?: string;
  private finalStand = false;
  private news?: string;
  private battle!: BattleState;
  private rng = makeRng(1);
  /** Q was pressed: your remaining vehicles this round act on their own. */
  private autoRound = false;
  private menu = 0;
  private targetIndex = 0;
  private phase: Phase = 'order';
  private resultLines: string[] = [];
  private sprites = new Map<string, Phaser.GameObjects.Image>();
  private canvas!: Phaser.Textures.CanvasTexture;
  private lastSig = '';

  constructor() {
    super('battle');
  }

  init(data: BattleData): void {
    this.enemies0 = data.enemies.map((e) => ({ ...e }));
    this.allies0 = (data.allies ?? []).map((e) => ({ ...e }));
    this.reserve0 = (data.reserve ?? []).map((e) => ({ ...e }));
    this.allyClan = data.allyClan;
    this.finalStand = !!data.finalStand;
    this.news = data.news;
  }

  create(): void {
    this.rng = makeRng(randomSeed());
    this.battle = startRound(startBattle(getState(), this.enemies0, this.allies0, this.allyClan, this.reserve0), this.rng);
    if (this.news) this.battle.log.push(this.news);
    this.autoRound = false;
    this.menu = 0;
    this.phase = 'order';
    this.resultLines = [];
    this.lastSig = '';
    this.sprites = new Map();

    this.drawBackground();
    this.makeSprites();

    if (this.textures.exists('battle-ui')) this.textures.remove('battle-ui');
    this.canvas = this.textures.createCanvas('battle-ui', W, H) as Phaser.Textures.CanvasTexture;
    this.add.image(0, 0, 'battle-ui').setOrigin(0, 0).setDepth(20);

    this.bindKeys();
    this.next();
  }

  update(): void {
    this.makeSprites();
    this.layoutSprites();
    this.redraw();
  }

  // --------------------------------------------------------------- sprites

  private makeSprites(): void {
    const s = getState();
    for (const [uid, img] of this.sprites) {
      if (this.battle.units.some((u) => u.uid === uid)) continue;
      img.destroy();
      this.sprites.delete(uid);
    }
    for (const u of this.battle.units) {
      if (this.sprites.has(u.uid)) continue;
      let key: string;
      let scale = 2;
      if (u.role === 'lead') {
        key = ensureRigTextures(this, s.vehicle)[0];
        scale = s.vehicle.hullId === 'scout' ? 2 : 1;
      } else if (u.side === 'player' && !u.ally) {
        const e = s.caravan.find((x) => x.id === u.escortId);
        key = ensureCaravanTextures(this, e!)[0];
      } else {
        key = ensureEnemyTexture(this, u.role, u.level ?? 1);
        // the baron's own war rig towers over the rest
        if (u.guns.length >= 4) scale = 3;
      }
      // player sprites face up and enemy sprites face down; a quarter turn faces each at the other side
      const rotation = u.ally ? -Math.PI / 2 : Math.PI / 2;
      const img = this.add.image(0, 0, key).setScale(scale).setRotation(rotation).setDepth(10);
      if (u.ally) img.setTint(0x9fe8ff);
      if (u.role === 'lead') {
        const l = rigLayout(s.vehicle.hullId);
        img.setOrigin(l.pivotX / l.w, 0.5);
      }
      this.sprites.set(u.uid, img);
    }
  }

  /** Where each unit stands: its side, its row and its place in the row. */
  private positionOf(u: Unit, units = this.battle.units): { x: number; y: number } {
    const rowMates = units.filter((x) => x.side === u.side && x.row === u.row);
    return unitSpot(u.side, u.row, rowMates.findIndex((x) => x.uid === u.uid), rowMates.length);
  }

  private layoutSprites(): void {
    for (const u of this.battle.units) {
      const img = this.sprites.get(u.uid);
      if (!img) continue;
      const p = this.positionOf(u);
      img.setPosition(p.x, p.y).setAlpha(isAlive(u) ? 1 : 0.2);
    }
  }

  // ----------------------------------------------------------------- input

  private bindKeys(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.removeAllListeners();
    for (const key of ['UP', 'W']) kb.on(`keydown-${key}`, () => this.step(-1, 'vertical'));
    for (const key of ['DOWN', 'S']) kb.on(`keydown-${key}`, () => this.step(1, 'vertical'));
    for (const key of ['LEFT', 'A']) kb.on(`keydown-${key}`, () => this.step(-1, 'horizontal'));
    for (const key of ['RIGHT', 'D']) kb.on(`keydown-${key}`, () => this.step(1, 'horizontal'));
    for (const key of ['ENTER', 'SPACE']) kb.on(`keydown-${key}`, () => this.confirm());
    for (const key of ['ESC', 'BACKSPACE']) kb.on(`keydown-${key}`, () => this.back());
    kb.on('keydown-Q', () => this.autoRest());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  /** Your own vehicles (allied riders fight on their own). */
  private mine(): Unit[] {
    return living(this.battle, 'player').filter((u) => !u.ally);
  }

  /** The vehicle waiting for your order, if it is your turn. */
  private activeUnit(): Unit | undefined {
    return this.phase === 'order' || this.phase === 'target' ? currentUnit(this.battle) : undefined;
  }

  private menuItems(): OrderType[] {
    const u = this.activeUnit();
    return u ? ordersFor(this.battle, u) : [];
  }

  /** Who the highlighted order may be aimed at. */
  private targetChoices(): Unit[] {
    const u = this.activeUnit();
    const type = this.menuItems()[this.menu];
    if (!u) return [];
    if (type === 'fire') return targetsFor(this.battle, u, spottedNow(this.battle));
    if (type === 'guard') return this.mine().filter((m) => m.uid !== u.uid);
    if (type === 'repair' || type === 'kit' || type === 'smoke') return this.mine();
    return [];
  }

  private step(dir: number, axis: 'vertical' | 'horizontal'): void {
    if (this.phase === 'order' && axis === 'vertical') {
      const n = this.menuItems().length;
      if (n > 0) this.menu = (this.menu + dir + n) % n;
    } else if (this.phase === 'target') {
      const n = this.targetChoices().length;
      if (n > 0) this.targetIndex = (this.targetIndex + dir + n) % n;
    }
  }

  private confirm(): void {
    if (!this.activeUnit()) return;
    if (this.phase === 'order') {
      const type = this.menuItems()[this.menu];
      if (type === 'fire' || type === 'guard' || type === 'repair' || type === 'kit' || type === 'smoke') {
        const choices = this.targetChoices();
        if (choices.length === 0) return;
        // start on the weakest enemy, or the most hurt ally
        const sorted = [...choices].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        this.targetIndex = choices.indexOf(sorted[0]);
        this.phase = 'target';
        return;
      }
      this.act({ type } as Order);
    } else if (this.phase === 'target') {
      const type = this.menuItems()[this.menu] as 'fire' | 'guard' | 'repair' | 'kit' | 'smoke';
      const target = this.targetChoices()[this.targetIndex];
      if (target) this.act({ type, target: target.uid });
    }
  }

  private back(): void {
    if (this.phase === 'target') this.phase = 'order';
  }

  /** Q: sensible orders for this vehicle and the rest of yours until the round ends. */
  private autoRest(): void {
    const u = this.activeUnit();
    if (!u) return;
    this.autoRound = true;
    this.act(autoOrders(this.battle)[u.uid]);
  }

  /** Whose turn is it? Wait for your order, or let them (or the auto pilot) move. */
  private next(): void {
    const u = currentUnit(this.battle);
    if (!u) return;
    this.menu = 0;
    if (u.side === 'player' && !u.ally && !this.autoRound) {
      this.phase = 'order';
      return;
    }
    this.phase = 'resolving';
    this.time.delayedCall(ENEMY_PAUSE_MS, () =>
      this.act(u.side === 'player' ? autoOrders(this.battle)[u.uid] : undefined),
    );
  }

  private act(order: Order | undefined): void {
    const before = this.battle;
    this.battle = takeTurn(before, order, this.rng);
    this.feedback(before, this.battle);
    if (this.battle.round !== before.round) this.autoRound = false;
    const flight = shotsDuration(this.battle.shots.length);
    playShots(this, this.battle.shots, (uid) => {
      // the volley that ends a wave still has to land on the ones who just left the field
      const units = this.battle.units.some((x) => x.uid === uid) ? this.battle.units : before.units;
      const u = units.find((x) => x.uid === uid);
      return u ? this.positionOf(u, units) : null;
    });
    if (this.battle.outcome !== 'ongoing') {
      this.phase = 'over';
      this.time.delayedCall(flight, () => this.finish());
      return;
    }
    this.phase = 'resolving';
    this.time.delayedCall(Math.max(TURN_PAUSE_MS, flight), () => this.next());
  }

  private feedback(before: BattleState, after: BattleState): void {
    let mineHurt = false;
    const was = (uid: string): number => before.units.find((x) => x.uid === uid)?.hp ?? 0;
    if (after.units.some((u) => u.hp < was(u.uid))) sound.play('shot');
    if (after.units.some((u) => u.hp <= 0 && was(u.uid) > 0)) sound.play('boom');
    else if (after.units.some((u) => u.side === 'player' && u.hp < was(u.uid))) sound.play('hit');
    if (after.units.some((u) => u.hp > was(u.uid))) sound.play('repair');
    for (const u of after.units) {
      const prev = before.units.find((x) => x.uid === u.uid);
      const img = this.sprites.get(u.uid);
      if (!prev || !img) continue;
      if (u.hp < prev.hp) {
        img.setTintFill(u.side === 'player' ? 0xff3030 : 0xffffff);
        this.time.delayedCall(110, () => img.clearTint());
        if (u.side === 'player') mineHurt = true;
      } else if (u.hp > prev.hp) {
        img.setTintFill(0x7dff3a);
        this.time.delayedCall(140, () => img.clearTint());
      }
    }
    if (mineHurt) this.cameras.main.shake(140, 0.006);
  }

  private finish(): void {
    sound.play(this.battle.outcome === 'lost' ? 'lose' : 'win');
    const state = getState();
    const loot = this.battle.outcome === 'won' ? battleLoot([...this.enemies0, ...this.reserve0], this.rng) : { credits: 0, cargo: 0 };
    const hurt = applyInjuries(state, applyBattleResult(state, this.battle, loot), this.rng);
    const salvage =
      this.battle.outcome === 'won' ? applySalvage(hurt.state, [...this.enemies0, ...this.reserve0], this.rng) : { state: hurt.state, report: [] };
    const next = grantXp(salvage.state, this.battle.outcome === 'won' ? CREW_XP.BATTLE : 0);
    const report = hurt.report;
    const risen = levelUps(salvage.state, next);
    setState(next);
    const wrecked = hurt.state.caravan.filter((e) => e.hp <= 0).length - state.caravan.filter((e) => e.hp <= 0).length;
    if (this.battle.outcome === 'won') {
      const gained = Math.round(next.vehicle.cargo - state.vehicle.cargo);
      this.resultLines = ['VICTORY', `+${loot.credits} CR   +${gained} X`];
    } else if (this.battle.outcome === 'fled') {
      this.resultLines = ['THE CARAVAN GOT AWAY'];
    } else if (this.finalStand) {
      this.resultLines = ['THE BARON HAS YOU'];
    } else {
      const taken = Math.floor(state.credits);
      this.resultLines = ['THEY STRIPPED YOUR CARGO'];
      if (taken > 0) this.resultLines.push(`AND TOOK ${taken} CR`);
    }
    if (wrecked > 0) this.resultLines.push(`${wrecked} ESCORT${wrecked > 1 ? 'S' : ''} WRECKED - REPAIR IN A CITY`);
    if (report.length > 3) report.splice(2, report.length - 2, `AND ${report.length - 2} MORE CASUALTIES`);
    const news = [...salvage.report.slice(0, 2), ...risen.slice(0, 2), ...report];
    this.resultLines.push(...news);
    // salvage and casualties need time to be read
    this.time.delayedCall(RESULT_MS + news.length * 700, () => {
      const outcome = this.battle.outcome;
      this.scene.stop();
      this.scene.get('drive').events.emit('battle-done', outcome);
    });
  }

  // ---------------------------------------------------------------- drawing

  private drawBackground(): void {
    const g = this.add.graphics().setDepth(0);
    const hex = (c: string): number => parseInt(c.slice(1), 16);
    g.fillStyle(0x12062a, 1);
    g.fillRect(0, 0, W, H);
    const horizon = 70;
    for (let y = 0; y < 36; y++) {
      if (y > 16 && y % 4 < (y - 16) / 5) continue;
      g.fillStyle(hex(PAL.SUN[Math.min(11, Math.floor(y / 3))]), 1);
      g.fillRect(0, horizon - 40 + y, W, 1);
    }
    g.fillStyle(hex(PAL.night), 1);
    g.fillRect(0, horizon, W, H - horizon);
    g.lineStyle(1, hex(PAL.cyan), 0.25);
    for (let i = 1; i <= 12; i++) {
      const y = Math.round(horizon + i * i * 2);
      g.lineBetween(0, y, W, y);
    }
    for (let x = -400; x <= W + 400; x += 60) g.lineBetween(W / 2, horizon, x, H);
    g.fillStyle(hex(PAL.pink), 1);
    g.fillRect(0, horizon, W, 1);
  }

  private redraw(): void {
    const sig = JSON.stringify({
      b: this.battle,
      m: this.menu,
      t: this.targetIndex,
      p: this.phase,
      r: this.resultLines,
    });
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    const ctx = this.canvas.getContext();
    ctx.clearRect(0, 0, W, H);
    this.drawUi(ctx);
    this.canvas.refresh();
  }

  private text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, scale = 1): void {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    drawText(ctx, s, 0, 0, color, scale > 1 ? `${color}55` : undefined);
    ctx.restore();
  }

  private drawUi(ctx: CanvasRenderingContext2D): void {
    const b = this.battle;
    const active = this.activeUnit();
    const mover = this.phase === 'over' ? undefined : currentUnit(b);
    const target = this.phase === 'target' ? this.targetChoices()[this.targetIndex] : undefined;

    this.text(ctx, 'BACK', COLUMN_X.player.back - 8, 76, '#7a6a9a');
    this.text(ctx, 'FRONT', COLUMN_X.player.front - 10, 76, '#7a6a9a');
    this.text(ctx, 'FRONT', COLUMN_X.enemy.front - 10, 76, '#7a6a9a');
    this.text(ctx, 'BACK', COLUMN_X.enemy.back - 8, 76, '#7a6a9a');

    // unit plates: name, hull bar, current order
    for (const u of b.units) {
      const p = this.positionOf(u);
      const alive = isAlive(u);
      const color = u.side === 'player' ? (u.role === 'lead' ? PAL.cyan : PAL.white) : PAL.pirate;
      const name = u.role === 'lead' ? 'YOU' : u.name;
      this.text(ctx, name, p.x - textWidth(name) / 2, p.y + 18, alive ? (u.ally ? PAL.cyan : color) : '#4a3a5a');
      ctx.fillStyle = '#2a1a40';
      ctx.fillRect(p.x - 16, p.y + 25, 32, 3);
      ctx.fillStyle = u.side === 'player' ? PAL.pink : PAL.pirate;
      ctx.fillRect(p.x - 16, p.y + 25, Math.round(32 * Math.max(0, u.hp / u.maxHp)), 3);
      const stance = u.guarding ? 'GUARD' : u.stance?.toUpperCase();
      if (stance && alive) this.text(ctx, stance, p.x - 12, p.y - 26, PAL.amber);
      if (mover && u.uid === mover.uid) {
        ctx.strokeStyle = mover.side === 'player' ? PAL.cyan : PAL.pirate;
        ctx.strokeRect(p.x - 26.5, p.y - 20.5, 53, 52);
      }
      if (target && u.uid === target.uid) {
        ctx.strokeStyle = PAL.amber;
        ctx.strokeRect(p.x - 26.5, p.y - 20.5, 53, 52);
        this.text(ctx, '>', p.x - 36, p.y - 3, PAL.amber, 2);
      }
    }

    for (const u of b.units) {
      if (!u.smoke || !isAlive(u)) continue;
      const p = this.positionOf(u);
      for (const [dx, dy, r] of [[-16, 4, 13], [0, -6, 17], [17, 5, 12], [3, 12, 14], [-9, -9, 9]]) {
        ctx.fillStyle = 'rgba(170,165,195,0.55)';
        ctx.beginPath();
        ctx.arc(p.x + dx, p.y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.text(ctx, `SMOKE ${u.smoke}`, p.x - 14, p.y - 2, PAL.white);
    }

    if (this.phase === 'target' && this.menuItems()[this.menu] === 'fire') {
      const choices = this.targetChoices();
      const covered = living(b, 'enemy').some((u) => u.row === 'back' && !choices.some((c) => c.uid === u.uid));
      if (covered) {
        const note = 'BACK ROW COVERED BY THEIR FRONT ROW';
        this.text(ctx, note, COLUMN_X.enemy.front + 55 - textWidth(note) / 2, 62, PAL.amber);
      }
    }

    // log
    ctx.fillStyle = 'rgba(7,3,12,0.65)';
    ctx.fillRect(4, 4, 330, 34);
    b.log.slice(-3).forEach((line, i) => this.text(ctx, line.toUpperCase(), 8, 8 + i * 9, i === 2 ? PAL.white : PAL.dawn));
    const round = `ROUND ${b.round}`;
    this.text(ctx, round, W - textWidth(round) - 6, 6, PAL.cyan);

    // order panel
    ctx.fillStyle = 'rgba(10,4,20,0.9)';
    ctx.fillRect(0, PANEL_Y, W, H - PANEL_Y);
    ctx.fillStyle = PAL.pink;
    ctx.fillRect(0, PANEL_Y, W, 1);

    if (active) {
      const title = active.role === 'lead' ? 'YOUR RIG' : active.name;
      this.text(ctx, `ORDERS FOR ${title}`, 10, PANEL_Y + 7, PAL.cyan);
      this.menuItems().forEach((type, i) => {
        const selected = i === this.menu;
        const label =
          type === 'kit'
            ? `${ORDER_LABEL.kit} (${b.repairKits})`
            : type === 'smoke'
              ? `${ORDER_LABEL.smoke} (${b.smoke})`
              : ORDER_LABEL[type];
        this.text(ctx, `${selected ? '>' : ' '} ${label}`, 10, PANEL_Y + 19 + i * 9, selected ? PAL.amber : '#b8a8d8');
      });
      const help =
        this.phase === 'target'
          ? 'LEFT/RIGHT: PICK TARGET   ENTER: CONFIRM   ESC: BACK'
          : 'UP/DOWN: ORDER   ENTER: CHOOSE   Q: AUTO UNTIL THE ROUND ENDS';
      this.text(ctx, help, 10, H - 9, '#7a6a9a');
    }

    // the turn order from now on, running into the next round
    this.text(ctx, 'TURN ORDER', 330, PANEL_Y + 7, PAL.cyan);
    const alive = (uid: string): Unit | undefined => b.units.find((u) => u.uid === uid && isAlive(u));
    const coming = [...b.queue.slice(b.turn), ...b.queue.slice(0, b.turn)].flatMap((uid) => alive(uid) ?? []);
    coming.slice(0, ORDER_ROWS).forEach((u, i) => {
      const name = u.role === 'lead' ? 'YOUR RIG' : u.name;
      const color = u.side === 'enemy' ? PAL.pirate : u.ally ? PAL.cyan : PAL.white;
      const now = i === 0 && this.phase !== 'over';
      this.text(ctx, `${now ? '>' : ' '} ${name}`, i < 4 ? 330 : 480, PANEL_Y + 19 + (i % 4) * 9, now ? PAL.amber : color);
    });

    if (this.resultLines.length) {
      ctx.fillStyle = 'rgba(7,3,12,0.75)';
      ctx.fillRect(0, 90, W, 24 + this.resultLines.length * 18);
      this.resultLines.forEach((line, i) => {
        const scale = i === 0 ? 2 : 1;
        this.text(ctx, line, (W - textWidth(line) * scale) / 2, 100 + i * 18, i === 0 ? PAL.amber : PAL.white, scale);
      });
    }
  }
}
