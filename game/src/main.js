// Ember Clash — the match: screens, rounds, hits, projectiles and the loop.
//
// Screens: title → select → fight (round intro, fighting, round end) → match
// end → title. The loop runs at a fixed 60 steps a second so a fight plays the
// same on any machine; rendering draws the current state every animation frame.
// Hitstop freezes both fighters for a few frames after a clean hit, and a heavy
// blow shakes the whole canvas. Projectiles (Ember's fireball, Boulder's
// shockwave) are plain objects the match steps and collides itself.
import { ARENA, FEEL, METER, ROUND_END_FRAMES, ROUND_INTRO_FRAMES, VIEW } from './config.js';
import { FIGHTER_ORDER, FIGHTERS } from './moves.js';
import { Fighter, STATE } from './fighter.js';
import { CPU } from './ai.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { drawBanner, drawFighter, drawHUD, drawParticles, drawSelect, drawStage, drawTitle } from './render.js';
import { stageShot } from './shots.js';

const SCREEN = { TITLE: 'title', SELECT: 'select', FIGHT: 'fight', END: 'end' };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new Sound();
    this.cpu = new CPU();
    this.screen = SCREEN.TITLE;
    this.sel = { p1: 'ember', p2: 'gale', cpu: false };
    this.p1 = null;
    this.p2 = null;
    this.projectiles = [];
    this.particles = [];
    this.timer = ARENA.roundSeconds * 60;
    this.round = 1;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.time = 0;
    this.banner = null;
    this.hover = { x: 0, y: 0 };
    this.titleButtons = null;
    this.selectButtons = null;
    this.accum = 0;
    this.lastTs = 0;
  }

  startFight() {
    this.p1 = new Fighter(FIGHTERS[this.sel.p1], 1, 300);
    this.p2 = new Fighter(FIGHTERS[this.sel.p2], 2, 916);
    this.p1.fullReset(300);
    this.p2.fullReset(916);
    this.projectiles = [];
    this.particles = [];
    this.timer = ARENA.roundSeconds * 60;
    this.round = 1;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.banner = { text: 'ROUND 1', sub: `${this.p1.def.name} vs ${this.p2.def.name}`, frame: 0, total: ROUND_INTRO_FRAMES };
    this.screen = SCREEN.FIGHT;
    this.cpu.reset();
  }

  nextRound() {
    const p1x = 300;
    const p2x = 916;
    this.p1.reset(p1x);
    this.p2.reset(p2x);
    this.projectiles = [];
    this.particles = [];
    this.timer = ARENA.roundSeconds * 60;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: '', frame: 0, total: ROUND_INTRO_FRAMES };
  }

  endRound(winner) {
    if (winner) winner.roundsWon += 1;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    if (winner) {
      winner.state = STATE.WIN;
      winner.stateFrame = 0;
      this.banner = { text: winner === this.p1 ? `${this.p1.def.name} WINS` : `${this.p2.def.name} WINS`, sub: '', frame: 0, total: ROUND_END_FRAMES };
    } else {
      this.banner = { text: 'DRAW', sub: '', frame: 0, total: ROUND_END_FRAMES };
    }
  }

  endMatch(winner) {
    this.phase = 'matchEnd';
    this.phaseFrame = 0;
    this.screen = SCREEN.END;
    this.banner = { text: `${winner.def.name} WINS THE MATCH`, sub: 'Click or press Enter for the title screen', frame: 0, total: 10 ** 9 };
  }

  // ------------------------------------------------------------ combat ----

  spawnProjectile(owner, kind, move) {
    const dir = owner.facing;
    const y = kind === 'shockwave' ? ARENA.floorY - 24 : ARENA.floorY - 108;
    const x = dir === 1 ? owner.front + 6 : owner.front - 36;
    this.projectiles.push({
      kind, owner, x, y, vx: dir * move.speed, damage: move.damage,
      knock: move.knock, w: kind === 'shockwave' ? 40 : 30, h: kind === 'shockwave' ? 30 : 30,
      hasHit: false,
    });
    this.particles.push({ kind, x, y, age: 0, life: 9999, seed: Math.random() * 6 });
    if (kind === 'fireball') this.sound.fireball();
    else this.sound.slam();
  }

  resolveAttack(att, def) {
    const box = att.attackBox();
    if (!box || att.moveHasHit) return;
    const body = def.bodyBox();
    const overlap = box.x < body.x + body.w && box.x + box.w > body.x &&
      box.y < body.y + body.h && box.y + box.h > body.y;
    if (!overlap) return;
    att.moveHasHit = true;
    const move = att.move;
    const result = def.takeHit(move, att);
    att.gainMeter(METER.onHitDealt);
    this.hitstop = move.damage >= 9 ? FEEL.hitstopHeavy : FEEL.hitstopLight;
    this.shake = move.damage >= 9 ? FEEL.shakeHeavy : FEEL.shakeLight;
    const cx = def.centerX - def.facing * 20;
    this.particles.push({ kind: 'spark', x: cx, y: def.y - 100, age: 0, life: 14, seed: Math.random() * 6, color: result === 'blocked' ? '#aee2ff' : '#ffd678' });
    if (result === 'blocked') this.sound.block();
    else this.sound.punch(move.damage >= 9);
    if (def.health <= 0) {
      this.sound.ko();
      this.shake = FEEL.shakeHeavy + 4;
    }
  }

  stepProjectiles() {
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      // The visible particle rides with the projectile.
      const part = this.particles.find((p) => p.kind === pr.kind && p.life === 9999);
      if (part) { part.x = pr.x; part.y = pr.y; }
      const foe = pr.owner === this.p1 ? this.p2 : this.p1;
      if (!pr.hasHit && foe.state !== STATE.KO) {
        const body = foe.bodyBox();
        const overlap = pr.x < body.x + body.w && pr.x + pr.w > body.x &&
          pr.y < body.y + body.h && pr.y + pr.h > body.y;
        if (overlap) {
          pr.hasHit = true;
          const result = foe.takeHit({ damage: pr.damage, knock: pr.knock }, pr.owner);
          this.hitstop = FEEL.hitstopSpecial;
          this.shake = FEEL.shakeHeavy;
          this.particles.push({ kind: 'spark', x: pr.x, y: pr.y, age: 0, life: 14, seed: 1, color: result === 'blocked' ? '#aee2ff' : '#ffd678' });
          if (result === 'blocked') this.sound.block();
          else this.sound.punch(true);
          if (foe.health <= 0) this.sound.ko();
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.hasHit && pr.x > -80 && pr.x < VIEW.width + 80);
    this.particles = this.particles.filter((p) => !(p.life === 9999 && !this.projectiles.some((pr) => pr.kind === p.kind)));
  }

  separateBodies() {
    const a = this.p1;
    const b = this.p2;
    if (a.state === STATE.KO || b.state === STATE.KO) return;
    const overlap = a.x < b.x + b.width && a.x + a.width > b.x;
    if (!overlap) return;
    const push = ((a.x + a.width) - b.x) / 2;
    if (a.centerX < b.centerX) {
      a.x = Math.max(ARENA.left, a.x - push);
      b.x = Math.min(ARENA.right - b.width, b.x + push);
    } else {
      a.x = Math.min(ARENA.right - a.width, a.x + push);
      b.x = Math.max(ARENA.left, b.x - push);
    }
  }

  stepFight() {
    this.phaseFrame += 1;
    if (this.banner) this.banner.frame += 1;
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.stepParticlesOnly();
      return;
    }
    if (this.phase === 'intro') {
      if (this.phaseFrame >= ROUND_INTRO_FRAMES) {
        this.phase = 'fight';
        this.phaseFrame = 0;
        this.banner = { text: 'FIGHT!', sub: '', frame: 0, total: 45 };
        this.sound.roundStart();
      }
      return;
    }
    if (this.phase === 'roundEnd') {
      this.stepParticlesOnly();
      if (this.phaseFrame >= ROUND_END_FRAMES) {
        const winner = this.matchWinner();
        if (winner) {
          this.endMatch(winner);
        } else {
          this.round += 1;
          this.nextRound();
        }
      }
      return;
    }
    if (this.phase === 'matchEnd') return;

    // Fighting: the clock runs, both fighters step, hits resolve.
    this.timer -= 1;
    const in1 = this.input.p1();
    const in2 = this.sel.cpu ? this.cpu.decide(this.p2, this.p1) : this.input.p2();
    this.p1.step(in1, this.p2);
    this.p2.step(in2, this.p1);
    this.separateBodies();
    // Specials that throw something loose it at the end of their wind-up.
    for (const [att] of [[this.p1], [this.p2]]) {
      if (att.state === STATE.ATTACK && att.move && att.move.name === 'special' &&
          (att.move.kind === 'fireball' || att.move.kind === 'shockwave') &&
          att.stateFrame === att.move.startup && !att.moveHasHit) {
        att.moveHasHit = true;
        this.spawnProjectile(att, att.move.kind, att.move);
      }
    }
    this.resolveAttack(this.p1, this.p2);
    this.resolveAttack(this.p2, this.p1);
    this.stepProjectiles();
    this.stepParticlesOnly();

    // Round end: a KO, or the clock running out.
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      const winner = this.p1.health > 0 ? this.p1 : this.p2.health > 0 ? this.p2 : null;
      this.banner = { text: 'K.O.!', sub: '', frame: 0, total: ROUND_END_FRAMES };
      this.endRound(winner);
    } else if (this.timer <= 0) {
      const winner = this.p1.health === this.p2.health ? null : this.p1.health > this.p2.health ? this.p1 : this.p2;
      this.banner = { text: 'TIME UP', sub: '', frame: 0, total: ROUND_END_FRAMES };
      this.endRound(winner);
    }
  }

  matchWinner() {
    if (this.p1.roundsWon >= 2) return this.p1;
    if (this.p2.roundsWon >= 2) return this.p2;
    return null;
  }

  stepParticlesOnly() {
    for (const p of this.particles) p.age += 1;
    this.particles = this.particles.filter((p) => p.age < p.life);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
  }

  // ------------------------------------------------------------ screens ----

  stepTitle() {
    this.time += 1;
    this.hover = { x: this.input.mouse.x, y: this.input.mouse.y };
    if (this.titleButtons && this.input.clickedIn(this.titleButtons.start)) {
      this.sound.unlock();
      this.sound.select();
      this.screen = SCREEN.SELECT;
    }
    if (this.input.pressed.has('Enter')) {
      this.sound.unlock();
      this.screen = SCREEN.SELECT;
    }
  }

  stepSelect() {
    this.time += 1;
    this.hover = { x: this.input.mouse.x, y: this.input.mouse.y };
    const pressed = this.input.pressed;
    const order = FIGHTER_ORDER;
    const moveSel = (who, dir) => {
      const i = order.indexOf(this.sel[who]);
      this.sel[who] = order[(i + dir + order.length) % order.length];
      this.sound.select();
    };
    if (pressed.has('KeyA')) moveSel('p1', -1);
    if (pressed.has('KeyD')) moveSel('p1', 1);
    if (pressed.has('ArrowLeft')) moveSel('p2', -1);
    if (pressed.has('ArrowRight')) moveSel('p2', 1);
    if (pressed.has('KeyC')) {
      this.sel.cpu = !this.sel.cpu;
      this.sound.select();
    }
    if (this.selectButtons) {
      for (const card of this.selectButtons.cards) {
        if (this.input.clickedIn(card)) {
          // A click picks for player 1; player 2 picks with the arrow keys.
          this.sel.p1 = card.id;
          this.sound.select();
        }
      }
      if (this.input.clickedIn(this.selectButtons.cpu)) {
        this.sel.cpu = !this.sel.cpu;
        this.sound.select();
      }
      if (this.input.clickedIn(this.selectButtons.start)) {
        this.sound.unlock();
        this.startFight();
      }
    }
    if (pressed.has('Enter')) {
      this.sound.unlock();
      this.startFight();
    }
  }

  stepEnd() {
    this.time += 1;
    if (this.input.pressed.has('Enter') || this.input.mouse.clicked) {
      this.input.consumeClick();
      this.screen = SCREEN.TITLE;
    }
  }

  step() {
    if (this.screen === SCREEN.TITLE) this.stepTitle();
    else if (this.screen === SCREEN.SELECT) this.stepSelect();
    else if (this.screen === SCREEN.FIGHT) this.stepFight();
    else if (this.screen === SCREEN.END) this.stepEnd();
    this.input.endFrame();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    if (this.screen === SCREEN.TITLE) {
      this.titleButtons = drawTitle(ctx, this.time, this.hover);
    } else if (this.screen === SCREEN.SELECT) {
      this.selectButtons = drawSelect(ctx, this.sel, this.hover);
    } else {
      drawStage(ctx, this.time);
      if (this.p1 && this.p2) {
        drawFighter(ctx, this.p2);
        drawFighter(ctx, this.p1);
        drawParticles(ctx, this.particles);
        drawHUD(ctx, this);
        if (this.banner && this.banner.frame < this.banner.total) {
          drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.frame, this.banner.total);
        }
      }
      if (this.screen === SCREEN.END && this.banner) {
        drawBanner(ctx, this.banner.text, this.banner.sub, Math.min(this.banner.frame, 30), 60);
      }
    }
    ctx.restore();
  }

  frame(ts) {
    const dt = Math.min(100, ts - (this.lastTs || ts));
    this.lastTs = ts;
    this.accum += dt;
    const stepMs = 1000 / 60;
    let guard = 0;
    while (this.accum >= stepMs && guard < 5) {
      this.accum -= stepMs;
      this.step();
      guard += 1;
    }
    this.time += 1;
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }
}

// --------------------------------------------------------------- bootstrap ----

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const canvas = document.getElementById('game');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const game = new Game(canvas);
window.__game = game;

if (shot) {
  // Screenshot mode: build one exact frame and draw it once. No loop, no
  // timers, no audio — the same renderer the live game uses, frozen mid-fight.
  stageShot(game, shot);
  game.render();
  document.title = `Ember Clash — shot ${shot}`;
} else {
  requestAnimationFrame((t) => game.frame(t));
}
