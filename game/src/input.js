// Ember Clash — keyboard and mouse input.
//
// Two players share one keyboard. Held keys live in a Set; each frame the match
// reads a fresh snapshot per player ({left, right, jump, block, jab, kick,
// special}) where the attack keys fire only on the frame they go down, so one
// press is one swing. The mouse only ever clicks menu buttons; fights are
// keyboard-only, as a fighting game should be.
import { KEYS } from './config.js';

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 720;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 720;
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
    });
  }

  /** Snapshot for one player's binding set. Attack keys edge-trigger. */
  player(keys) {
    return {
      left: this.held.has(keys.left),
      right: this.held.has(keys.right),
      jump: this.pressed.has(keys.jump),
      block: this.held.has(keys.block),
      jab: this.pressed.has(keys.jab),
      kick: this.pressed.has(keys.kick),
      special: this.pressed.has(keys.special),
    };
  }

  p1() { return this.player(KEYS.p1); }
  p2() { return this.player(KEYS.p2); }

  /** True when the last click landed inside the given rectangle, then consumed. */
  clickedIn(rect) {
    if (!this.mouse.clicked) return false;
    const { clickX, clickY } = this.mouse;
    const hit = clickX >= rect.x && clickX <= rect.x + rect.w &&
      clickY >= rect.y && clickY <= rect.y + rect.h;
    if (hit) this.mouse.clicked = false;
    return hit;
  }

  consumeClick() {
    this.mouse.clicked = false;
  }

  /** Call once per frame, after the match has read the inputs. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
