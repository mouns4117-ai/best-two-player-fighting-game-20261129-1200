// Ember Clash — shared constants for the arena, the clock and the combat feel.
// One logical stage, 1280 by 720, scaled to the browser window by the renderer.
export const VIEW = { width: 1280, height: 720 };

export const ARENA = {
  floorY: 620,
  left: 90,
  right: 1190,
  gravity: 1.6,
  // Seconds on the round clock, frames per second of the fixed-step loop.
  roundSeconds: 60,
  fps: 60,
};

// Frames of hitstop (both fighters freeze) per hit strength, and the shake that
// follows a heavy blow. Small numbers: the game should feel snappy, not stuck.
export const FEEL = {
  hitstopLight: 3,
  hitstopHeavy: 7,
  hitstopSpecial: 9,
  shakeLight: 3,
  shakeHeavy: 8,
  koSlowmoFrames: 45,
};

export const METER = {
  max: 100,
  specialCost: 50,
  onHitDealt: 7,
  onHitTaken: 4,
  onBlocked: 3,
};

// Key bindings. Player 1 on the left hand, player 2 on the right hand and the
// arrows, so two people share one keyboard without reaching across each other.
export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', kick: 'Period', special: 'Slash',
  },
};

export const ROUND_INTRO_FRAMES = 150;
export const ROUND_END_FRAMES = 120;
