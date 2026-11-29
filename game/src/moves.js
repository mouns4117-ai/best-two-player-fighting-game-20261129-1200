// Ember Clash — the three fighters and their moves.
//
// Every fighter shares the same move skeleton (jab, kick, special) so the match-up
// is readable, but the numbers and the special are each fighter's own:
//   Ember  — balanced brawler, throws a fireball.
//   Gale   — long-legged striker, dashes through with a wing slash.
//   Boulder — slow golem, slams the ground and sends a shockwave along it.
//
// A move is frames: startup (wind-up, no hitbox yet), active (the hitbox is out),
// recovery (open to punishment). Range is how far the hitbox reaches from the
// fighter's front edge; damage is health lost on a clean hit (health is 100).
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'The Fox Brawler',
    color: '#e8542f',
    dark: '#8f2a12',
    accent: '#ffb03a',
    speed: 5.2,
    jump: 21,
    health: 100,
    // Fox: quick feet, middling reach, a fireball to keep the other honest.
    jab:    { startup: 5,  active: 3, recovery: 8,  range: 62,  damage: 5,  knock: 4,  hitstop: 3 },
    kick:   { startup: 10, active: 4, recovery: 14, range: 92,  damage: 9,  knock: 8,  hitstop: 6 },
    special: { kind: 'fireball', startup: 12, active: 2, recovery: 20, range: 0, damage: 12, knock: 10, hitstop: 8, speed: 9 },
  },
  gale: {
    id: 'gale',
    name: 'Gale',
    title: 'The Crane Striker',
    color: '#3f8fd2',
    dark: '#1d4e7d',
    accent: '#aee2ff',
    speed: 6.0,
    jump: 22,
    health: 90,
    // Crane: fastest feet and the longest kick in the game, but the lightest body.
    jab:    { startup: 4,  active: 3, recovery: 7,  range: 58,  damage: 4,  knock: 3,  hitstop: 3 },
    kick:   { startup: 9,  active: 4, recovery: 13, range: 118, damage: 8,  knock: 7,  hitstop: 6 },
    special: { kind: 'dash', startup: 8, active: 10, recovery: 16, range: 0, damage: 13, knock: 12, hitstop: 8, speed: 16 },
  },
  boulder: {
    id: 'boulder',
    name: 'Boulder',
    title: 'The Ridge Golem',
    color: '#6f9e4f',
    dark: '#334d22',
    accent: '#d8e8b0',
    speed: 3.8,
    jump: 18,
    health: 120,
    // Golem: walks slow and hits like a landslide; his slam shakes the whole ridge.
    jab:    { startup: 7,  active: 3, recovery: 11, range: 66,  damage: 7,  knock: 6,  hitstop: 4 },
    kick:   { startup: 13, active: 4, recovery: 18, range: 96,  damage: 12, knock: 11, hitstop: 7 },
    special: { kind: 'shockwave', startup: 14, active: 2, recovery: 22, range: 0, damage: 11, knock: 9, hitstop: 8, speed: 7 },
  },
};

export const FIGHTER_ORDER = ['ember', 'gale', 'boulder'];

// How long each state lasts once entered, in frames, where the move table does
// not already say. Blockstun is short on a jab and long on a heavy kick.
export const STUN = {
  hitLight: 12,
  hitHeavy: 20,
  blockLight: 7,
  blockHeavy: 12,
};
