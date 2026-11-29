// Ember Clash — a simple CPU opponent for player 2.
//
// The CPU is deliberately readable, not optimal: it walks into range, swings when
// it is close, sometimes blocks when the other fighter winds up, and jumps now
// and then. A human who learns the match-up beats it; a first-time player still
// gets a fight. It returns the same input shape the keyboard produces, and it
// only presses attack keys on the frames it decides to, like a real player.
export class CPU {
  constructor() {
    this.thinkFrame = 0;
    this.plan = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    this.reaction = 0;
  }

  reset() {
    this.plan = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    this.reaction = 0;
  }

  /** Decide this frame's input for `me` against `foe`. */
  decide(me, foe) {
    this.thinkFrame += 1;
    const out = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun' || me.state === 'attack') {
      return out;
    }
    const gap = foe.centerX - me.centerX;
    const dist = Math.abs(gap);
    const toward = gap > 0 ? 'right' : 'left';

    // Block when the foe is winding up a swing right in front of us.
    const foeAttacking = foe.state === 'attack' && foe.move && foe.stateFrame < foe.move.startup;
    if (foeAttacking && dist < 200 && Math.random() < 0.45) {
      out.block = true;
      return out;
    }

    // In range: swing. Kicks outrange jabs, specials come out when the meter is full.
    if (dist < 110) {
      if (me.meter >= 50 && Math.random() < 0.3) {
        out.special = true;
        return out;
      }
      const roll = Math.random();
      if (roll < 0.45) out.jab = true;
      else if (roll < 0.85) out.kick = true;
      else out.block = true;
      return out;
    }

    // Out of range: walk in, with an occasional hop to keep it lively.
    out[toward] = true;
    if (Math.random() < 0.02) out.jump = true;
    // A fireball from far away is worth throwing when the meter allows.
    if (me.meter >= 50 && dist > 300 && Math.random() < 0.06) out.special = true;
    return out;
  }
}
