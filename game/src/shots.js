// Ember Clash — the four screenshot scenes behind ?shot=.
//
// Each scene builds one exact frame from the game's own state and renderer: the
// fighters are put in real states (a kick mid-swing, a block, a KO on the floor)
// with real health, meter and timer values, then the frame is drawn once. No
// simulation runs and nothing is composited afterwards — the picture is what a
// player sees when the game really reaches that moment.
import { FIGHTERS } from './moves.js';
import { Fighter, STATE } from './fighter.js';

function baseFight(game, p1id, p2id) {
  game.p1 = new Fighter(FIGHTERS[p1id], 1, 300);
  game.p2 = new Fighter(FIGHTERS[p2id], 2, 916);
  game.p1.fullReset(300);
  game.p2.fullReset(916);
  game.projectiles = [];
  game.particles = [];
  game.timer = 47 * 60;
  game.round = 1;
  game.phase = 'fight';
  game.phaseFrame = 100;
  game.hitstop = 0;
  game.shake = 0;
  game.banner = null;
  game.screen = 'fight';
  game.time = 600;
}

export function stageShot(game, name) {
  if (name === 'title') {
    game.screen = 'title';
    game.time = 240;
    game.hover = { x: -10, y: -10 };
    return;
  }
  if (name === 'select') {
    game.screen = 'select';
    game.sel = { p1: 'ember', p2: 'boulder', cpu: false };
    game.time = 120;
    game.hover = { x: -10, y: -10 };
    return;
  }
  if (name === 'fight') {
    // Ember's kick lands on Gale: the kick is one frame into its active window,
    // Gale is in hitstun, sparks fly at the contact point.
    baseFight(game, 'ember', 'gale');
    game.p1.x = 560;
    game.p2.x = 660;
    game.p1.health = 82;
    game.p2.health = 71;
    game.p1.meter = 64;
    game.p2.meter = 38;
    game.p1.startMove('kick');
    game.p1.stateFrame = game.p1.move.startup + 1;
    game.p2.state = STATE.HIT;
    game.p2.stateFrame = 4;
    game.p2.stunFrames = 20;
    game.p2.flash = 3;
    game.particles.push({ kind: 'spark', x: 690, y: 520, age: 2, life: 14, seed: 1.2, color: '#ffd678' });
    game.particles.push({ kind: 'spark', x: 700, y: 505, age: 5, life: 14, seed: 4.0, color: '#ff7a2f' });
    game.particles.push({ kind: 'dust', x: 600, y: 616, age: 3, life: 20, seed: 0, color: '' });
    return;
  }
  if (name === 'special') {
    // Ember's fireball crosses the ridge while Gale jumps clear of it.
    baseFight(game, 'ember', 'gale');
    game.p1.x = 330;
    game.p2.x = 880;
    game.p1.health = 64;
    game.p2.health = 58;
    game.p1.meter = 30;
    game.p2.meter = 90;
    game.timer = 32 * 60;
    game.p1.state = STATE.ATTACK;
    game.p1.move = { ...FIGHTERS.ember.special, name: 'special' };
    game.p1.stateFrame = game.p1.move.startup + game.p1.move.active + 4;
    game.p2.state = STATE.JUMP;
    game.p2.stateFrame = 6;
    game.p2.y = 620 - 150;
    game.p2.vy = -6;
    game.p2.onGround = false;
    game.projectiles.push({
      kind: 'fireball', owner: game.p1, x: 560, y: 512, vx: 9,
      damage: 12, knock: 10, w: 30, h: 30, hasHit: false,
    });
    game.particles.push({ kind: 'fireball', x: 560, y: 512, age: 0, life: 9999, seed: 0, color: '' });
    return;
  }
  if (name === 'ko') {
    // The round is over: Boulder lies flat, Ember stands victorious, K.O. big.
    baseFight(game, 'ember', 'boulder');
    game.p1.x = 520;
    game.p2.x = 640;
    game.p1.health = 64;
    game.p2.health = 0;
    game.p1.meter = 78;
    game.p2.meter = 12;
    game.timer = 23 * 60;
    game.p1.roundsWon = 1;
    game.p1.state = STATE.WIN;
    game.p1.stateFrame = 30;
    game.p2.state = STATE.KO;
    game.p2.stateFrame = 40;
    game.p2.y = 620;
    game.p2.vy = 0;
    game.p2.onGround = true;
    game.phase = 'roundEnd';
    game.phaseFrame = 30;
    game.banner = { text: 'K.O.!', sub: '', frame: 20, total: 120 };
    game.particles.push({ kind: 'spark', x: 660, y: 540, age: 8, life: 14, seed: 2.5, color: '#ffd678' });
    game.particles.push({ kind: 'dust', x: 640, y: 616, age: 5, life: 20, seed: 0, color: '' });
    return;
  }
  // Unknown shot name: fall back to the title screen.
  game.screen = 'title';
  game.time = 240;
  game.hover = { x: -10, y: -10 };
}
