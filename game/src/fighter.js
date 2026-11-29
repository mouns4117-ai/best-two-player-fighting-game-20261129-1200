// Ember Clash — one fighter: body, physics and the state machine.
//
// A fighter is a rectangle that walks, jumps, blocks and swings. Its state is one
// of: idle, walk, jump, crouch (block), attack, hit, blockstun, ko. Attacks read
// their numbers from moves.js; the fighter only knows how to play them out frame
// by frame, and reports what happened (a hit landed, a projectile left) so the
// match can score it. Nothing here draws anything — render.js does that.
import { ARENA, METER } from './config.js';
import { FIGHTERS, STUN } from './moves.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 1 = left fighter, 2 = right fighter
    this.x = x;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.width = 82;
    this.height = 190;
    this.facing = side === 1 ? 1 : -1;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.health = def.health;
    this.maxHealth = def.health;
    this.meter = 0;
    this.roundsWon = 0;
    this.move = null; // the move table row currently playing, if any
    this.moveHasHit = false;
    this.onGround = true;
    this.blocking = false;
    this.walkFrame = 0;
    this.flash = 0; // frames of white hit-flash left, drawn by the renderer
  }

  get centerX() { return this.x + this.width / 2; }
  get top() { return this.y - this.height; }
  get front() { return this.facing === 1 ? this.x + this.width : this.x; }

  reset(x) {
    this.x = x;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 1 ? 1 : -1;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.health = this.def.health;
    this.meter = 0;
    this.move = null;
    this.moveHasHit = false;
    this.onGround = true;
    this.blocking = false;
    this.flash = 0;
  }

  fullReset(x) {
    this.reset(x);
    this.roundsWon = 0;
  }

  get busy() {
    return this.state === STATE.ATTACK || this.state === STATE.HIT ||
      this.state === STATE.BLOCKSTUN || this.state === STATE.KO;
  }

  get canAct() {
    return !this.busy && this.state !== STATE.WIN;
  }

  /** Begin a move. Returns false when the fighter cannot start it. */
  startMove(kind) {
    if (!this.canAct) return false;
    if (kind === 'special' && this.meter < METER.specialCost) return false;
    const move = this.def[kind];
    if (!move) return false;
    if (kind === 'special') this.meter -= METER.specialCost;
    // Keep the move's own kind ('fireball' / 'dash' / 'shockwave' for specials)
    // and remember which slot it came from under `name`.
    this.move = { ...move, name: kind };
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.moveHasHit = false;
    this.vx = 0;
    return true;
  }

  startBlock() {
    if (!this.canAct || !this.onGround) return;
    this.state = STATE.BLOCK;
    this.stateFrame = 0;
  }

  stopBlock() {
    if (this.state === STATE.BLOCK) {
      this.state = STATE.IDLE;
      this.stateFrame = 0;
    }
  }

  jump() {
    if (!this.canAct || !this.onGround) return;
    this.vy = -this.def.jump;
    this.onGround = false;
    this.state = STATE.JUMP;
    this.stateFrame = 0;
  }

  /** Called when an attack connects. Returns 'hit' or 'blocked'. */
  takeHit(move, attacker) {
    if (this.state === STATE.KO) return 'hit';
    const blocking = this.state === STATE.BLOCK && this.facing === -attacker.facing;
    const chip = blocking ? 1 : 0;
    this.health = Math.max(0, this.health - (blocking ? chip : move.damage));
    this.flash = 4;
    this.move = null;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateFrame = 0;
      this.vx = attacker.facing * 6;
      this.vy = -8;
      this.onGround = false;
      return 'hit';
    }
    if (blocking) {
      this.state = STATE.BLOCKSTUN;
      this.stateFrame = 0;
      this.stunFrames = move.damage >= 9 ? STUN.blockHeavy : STUN.blockLight;
      this.meter = Math.min(METER.max, this.meter + METER.onBlocked);
    } else {
      this.state = STATE.HIT;
      this.stateFrame = 0;
      this.stunFrames = move.damage >= 9 ? STUN.hitHeavy : STUN.hitLight;
      this.vx = attacker.facing * (move.knock * 0.6);
      this.meter = Math.min(METER.max, this.meter + METER.onHitTaken);
    }
    return blocking ? 'blocked' : 'hit';
  }

  gainMeter(amount) {
    this.meter = Math.min(METER.max, this.meter + amount);
  }

  /** The attack hitbox while the move is in its active frames, else null. */
  attackBox() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    const f = this.stateFrame;
    if (f < this.move.startup || f >= this.move.startup + this.move.active) return null;
    // A dashing fighter is the hitbox: a wide box ahead of the body.
    if (this.move.kind === 'dash') {
      const x = this.facing === 1 ? this.front - 13 : this.front - 77;
      return { x, y: this.y - 151, w: 90, h: 97 };
    }
    const reach = this.move.range;
    const x = this.facing === 1 ? this.front : this.front - reach;
    return { x, y: this.y - 151, w: reach, h: 97 };
  }

  bodyBox() {
    return { x: this.x, y: this.top, w: this.width, h: this.height };
  }

  /** One fixed step. `input` is {left, right, jump, block, jab, kick, special}. */
  step(input, foe) {
    this.stateFrame += 1;
    if (this.flash > 0) this.flash -= 1;

    // Face the other fighter whenever free to turn.
    if (this.canAct) this.facing = foe.centerX >= this.centerX ? 1 : -1;

    switch (this.state) {
      case STATE.ATTACK: {
        const m = this.move;
        const total = m.startup + m.active + m.recovery;
        // The dash special carries its owner forward through the active frames.
        if (m.kind === 'dash' && this.stateFrame >= m.startup &&
            this.stateFrame < m.startup + m.active) {
          this.vx = this.facing * m.speed;
        }
        if (this.stateFrame >= total) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
          this.move = null;
          this.vx = 0;
        }
        break;
      }
      case STATE.HIT:
      case STATE.BLOCKSTUN: {
        if (this.stateFrame >= (this.stunFrames || 12)) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }
      case STATE.KO: {
        // A knocked-out fighter tumbles and stays down.
        break;
      }
      default: {
        // Free states: idle, walk, jump, block. A winner stands still.
        if (!this.canAct) {
          this.vx = 0;
          break;
        }
        if (this.state === STATE.BLOCK) {
          this.vx = 0;
          if (!input.block) this.stopBlock();
        } else if (this.onGround) {
          let dir = 0;
          if (input.left) dir -= 1;
          if (input.right) dir += 1;
          // Walking into the other fighter is stopped by the match's separation.
          this.vx = dir * this.def.speed;
          if (dir !== 0) {
            this.state = STATE.WALK;
            this.walkFrame += 1;
          } else if (this.state === STATE.WALK) {
            this.state = STATE.IDLE;
            this.stateFrame = 0;
          }
          if (input.block) this.startBlock();
          else if (input.jump) this.jump();
          else if (input.jab) this.startMove('jab');
          else if (input.kick) this.startMove('kick');
          else if (input.special) this.startMove('special');
        } else {
          // Airborne: keep a little air control, no new attacks from the air.
          if (input.left) this.vx = Math.max(this.vx - 0.6, -this.def.speed);
          if (input.right) this.vx = Math.min(this.vx + 0.6, this.def.speed);
        }
        break;
      }
    }

    // Gravity and the floor.
    if (!this.onGround || this.vy !== 0) {
      this.vy += ARENA.gravity;
      this.y += this.vy;
      if (this.y >= ARENA.floorY) {
        this.y = ARENA.floorY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) {
          this.state = STATE.IDLE;
          this.stateFrame = 0;
        }
      }
    }
    this.x += this.vx;
    // Stay inside the arena.
    if (this.x < ARENA.left) this.x = ARENA.left;
    if (this.x + this.width > ARENA.right) this.x = ARENA.right - this.width;
  }
}

export function makeFighter(fighterId, side, x) {
  return new Fighter(FIGHTERS[fighterId], side, x);
}
