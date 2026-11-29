// Ember Clash — everything the eye sees, drawn on one canvas.
//
// The stage is a sunset ridge: gradient sky, a low sun, two mountain ridges, a
// wooden gate and banners, grass tufts on the fighting floor. The fighters are
// drawn as flat vector figures with distinct silhouettes — Ember the fox brawler,
// Gale the crane striker, Boulder the ridge golem — and their pose follows their
// state (walk cycle, wind-up, outstretched limb, recoil, lying flat when KO'd).
// The HUD is canvas-drawn too: health bars, round pips, the timer, meter bars.
import { ARENA, VIEW } from './config.js';
import { FIGHTER_ORDER } from './moves.js';

// ---------------------------------------------------------------- stage ----

export function drawStage(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 620);
  sky.addColorStop(0, '#2b1d4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#ffb03a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 640);
  // Low sun with a soft halo.
  const sunX = 640;
  const sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  halo.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 160, 0.35)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((t * 0.12 + i * 340) % 1500) - 120;
    const cy = 90 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 8, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far mountains, then the near ridge.
  ctx.fillStyle = '#4a2a5e';
  ridge(ctx, 0, 470, [[0, 470], [180, 330], [330, 440], [520, 300], [700, 450], [900, 320], [1080, 450], [1280, 360], [1280, 470]]);
  ctx.fillStyle = '#33203f';
  ridge(ctx, 0, 520, [[0, 520], [150, 420], [320, 510], [560, 400], [760, 520], [980, 410], [1180, 520], [1280, 460], [1280, 520]]);
  // Wooden gate on the left, banners on the right.
  ctx.fillStyle = '#5a2e22';
  ctx.fillRect(96, 420, 18, 200);
  ctx.fillRect(196, 420, 18, 200);
  ctx.fillRect(80, 408, 150, 20);
  ctx.fillRect(72, 436, 166, 12);
  ctx.fillStyle = '#e8542f';
  ctx.fillRect(240, 452, 26, 84);
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.moveTo(240, 536); ctx.lineTo(253, 512); ctx.lineTo(266, 536);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(1014, 452, 26, 84);
  ctx.fillStyle = '#aee2ff';
  ctx.beginPath();
  ctx.moveTo(1014, 536); ctx.lineTo(1027, 512); ctx.lineTo(1040, 536);
  ctx.closePath();
  ctx.fill();
  // The fighting floor: packed earth with a grass lip.
  const floor = ctx.createLinearGradient(0, 620, 0, 720);
  floor.addColorStop(0, '#7a5230');
  floor.addColorStop(1, '#4a2e1a');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 620, VIEW.width, 100);
  ctx.fillStyle = '#5d7a35';
  ctx.fillRect(0, 620, VIEW.width, 8);
  ctx.fillStyle = '#4a6428';
  for (let x = 30; x < VIEW.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 628); ctx.lineTo(x + 5, 612); ctx.lineTo(x + 10, 628);
    ctx.closePath();
    ctx.fill();
  }
  // Arena edge marks.
  ctx.strokeStyle = 'rgba(255, 176, 58, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ARENA.left, 622);
  ctx.lineTo(ARENA.left, 640);
  ctx.moveTo(ARENA.right, 622);
  ctx.lineTo(ARENA.right, 640);
  ctx.stroke();
}

function ridge(ctx, x0, y0, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.lineTo(1280, y0 + 160);
  ctx.lineTo(0, y0 + 160);
  ctx.closePath();
  ctx.fill();
}

// -------------------------------------------------------------- fighters ----

// Pose: given a fighter, work out where its limbs are this frame. Returns
// angles and extensions the draw code turns into shapes.
//
// A limb is drawn pointing down, then rotated by its angle; the direction it
// ends up pointing is (-sin a, cos a). So a NEGATIVE angle swings a limb
// forward (toward the foe) and a positive angle swings it back: a jab or kick
// at full extension is about -1.5 (horizontal, forward), a raised guard about
// -2.0 (forward and up), a hanging arm about -0.25.
function pose(f) {
  const p = {
    crouch: 0, armFront: -0.25, armBack: 0.25, armFrontExt: 0,
    legFront: 0, legBack: 0, legFrontExt: 0,
  };
  const s = f.state;
  const fr = f.stateFrame;
  if (s === 'idle') {
    const bob = Math.sin((f.walkFrame + fr) * 0.09) * 0.06;
    p.armFront = -0.25 - bob;
    p.armBack = 0.25 + bob;
  } else if (s === 'walk') {
    const sw = Math.sin(f.walkFrame * 0.35);
    p.legFront = sw * 0.5;
    p.legBack = -sw * 0.5;
    p.armFront = -sw * 0.35;
    p.armBack = sw * 0.35;
  } else if (s === 'jump') {
    p.legFront = -0.6;
    p.legBack = 0.4;
    p.armFront = -2.4;
    p.armBack = -2.0;
  } else if (s === 'block') {
    p.crouch = 1;
    p.armFront = -2.0;
    p.armBack = -1.7;
    p.legFront = -0.4;
    p.legBack = 0.3;
  } else if (s === 'attack' && f.move) {
    const m = f.move;
    if (f.move.name === 'jab') {
      const ext = fr < m.startup ? (fr / m.startup) * 0.4 : fr < m.startup + m.active ? 1 : 1 - ((fr - m.startup - m.active) / m.recovery) * 0.6;
      p.armFrontExt = ext;
      p.armFront = -1.5;
    } else if (f.move.name === 'kick') {
      const ext = fr < m.startup ? (fr / m.startup) * 0.35 : fr < m.startup + m.active ? 1 : 1 - ((fr - m.startup - m.active) / m.recovery) * 0.6;
      p.legFrontExt = ext;
      p.legFront = -1.45;
      p.armBack = 0.9;
    } else {
      // Specials: a big two-handed wind-up, then the release.
      const wind = fr < m.startup ? fr / m.startup : 1;
      p.armFront = -1.9 * wind;
      p.armBack = -1.9 * wind;
      p.crouch = 0.25 * wind;
    }
  } else if (s === 'hit' || s === 'blockstun') {
    p.armFront = 0.9;
    p.armBack = 1.2;
  } else if (s === 'win') {
    p.armFront = -2.6;
    p.armBack = -2.2;
  }
  return p;
}

export function drawFighter(ctx, f) {
  const d = f.def;
  const p = pose(f);
  ctx.save();
  ctx.translate(f.centerX, f.y);
  // Fighters are drawn 1.28x their logical size so they read at a glance when
  // the screenshots shrink; the logical body (82 by 190) matches the drawing.
  ctx.scale(f.facing * 1.284, 1.284);
  if (f.flash > 0) ctx.globalAlpha = 0.65;

  if (f.state === 'ko') {
    // Flat on the ground, face up, stars circling.
    ctx.translate(0, -14);
    ctx.rotate(f.facing * 0.06);
    body(ctx, d, 0, true);
    ctx.restore();
    drawStars(ctx, f.centerX, f.y - 150, f.stateFrame);
    return;
  }

  const crouchDrop = p.crouch * 26;
  const bob = f.state === 'idle' ? Math.sin(f.stateFrame * 0.08) * 2 : 0;
  const jumpLift = f.state === 'jump' ? -10 : 0;
  const hipY = -78 + crouchDrop + bob + jumpLift;
  const shoulderY = hipY - 42;
  const headY = shoulderY - 14;

  // Back leg, back arm (darker), then torso, head, front limbs.
  limb(ctx, -8, hipY, p.legBack, 34, d.dark, 7);
  limb(ctx, -6, shoulderY + 6, p.armBack, 30, d.dark, 6);
  // Tail for Ember, a sash for Gale, plates for Boulder.
  if (d.id === 'ember') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-14, hipY - 6);
    ctx.quadraticCurveTo(-52, hipY - 26 + Math.sin(f.stateFrame * 0.1) * 6, -46, hipY + 6);
    ctx.quadraticCurveTo(-30, hipY + 2, -14, hipY + 8);
    ctx.closePath();
    ctx.fill();
  }
  body(ctx, d, hipY, false, shoulderY);
  // Neck, so the head never floats above the torso.
  ctx.fillStyle = d.color;
  ctx.fillRect(-7, shoulderY - 22, 14, 24);
  // Head with each fighter's own silhouette.
  head(ctx, d, 0, headY, f);
  // Front arm: a jab extends it toward the foe.
  const armLen = 30 + p.armFrontExt * 42;
  limb(ctx, 8, shoulderY + 6, p.armFront, armLen, d.color, 7, true);
  // Front leg: a kick extends it toward the foe.
  const legLen = 34 + p.legFrontExt * 46;
  limb(ctx, 8, hipY, p.legFront, legLen, d.color, 8, p.legFrontExt > 0.2);
  ctx.restore();
}

function body(ctx, d, hipY, lying, shoulderY = null) {
  const top = shoulderY === null ? hipY - 42 : shoulderY;
  const bottom = lying ? hipY + 8 : hipY;
  ctx.fillStyle = d.color;
  if (lying) {
    roundRect(ctx, -46, -12, 92, 26, 12);
    ctx.fill();
    return;
  }
  // Torso: a tapered fighting stance torso.
  ctx.beginPath();
  ctx.moveTo(-16, top + 6);
  ctx.quadraticCurveTo(0, top - 6, 16, top + 6);
  ctx.lineTo(13, bottom);
  ctx.lineTo(-13, bottom);
  ctx.closePath();
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-14, bottom - 12, 28, 8);
  if (d.id === 'boulder') {
    // Rock plates on the chest.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-10, top + 12); ctx.lineTo(0, top + 22); ctx.lineTo(10, top + 12);
    ctx.lineTo(6, top + 30); ctx.lineTo(-6, top + 30);
    ctx.closePath();
    ctx.fill();
  }
}

function head(ctx, d, x, y, f) {
  ctx.fillStyle = d.color;
  if (d.id === 'ember') {
    // Fox ears.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 6); ctx.lineTo(x - 20, y - 30); ctx.lineTo(x - 4, y - 14);
    ctx.closePath();
    ctx.moveTo(x + 14, y - 6); ctx.lineTo(x + 20, y - 30); ctx.lineTo(x + 4, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    // Snout.
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 2); ctx.lineTo(x + 24, y + 6); ctx.lineTo(x + 8, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x + 22, y + 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.id === 'gale') {
    // Tall crane head with a headband and a beak mask.
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 12, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(x - 13, y - 12, 26, 5);
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 2); ctx.lineTo(x + 24, y + 2); ctx.lineTo(x + 8, y + 6);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golem: a small heavy head sunk into the shoulders, glowing eyes.
    ctx.fillStyle = d.dark;
    roundRect(ctx, x - 14, y - 12, 28, 24, 6);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(x - 5, y - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 6, y - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes (all fighters, looking toward the foe).
  if (d.id !== 'boulder') {
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x + 6, y - 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function limb(ctx, x, y, angle, len, color, width, fist = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, len);
  ctx.stroke();
  if (fist) {
    ctx.beginPath();
    ctx.arc(0, len, width * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, x, y, frame) {
  ctx.fillStyle = '#ffd678';
  for (let i = 0; i < 3; i += 1) {
    const a = (frame * 0.08) + (i * Math.PI * 2) / 3;
    const sx = x + Math.cos(a) * 34;
    const sy = y + Math.sin(a) * 10;
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// -------------------------------------------------------------- particles ----

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3 + p.seed;
        const r = 4 + (p.age / p.life) * 22;
        ctx.moveTo(p.x + Math.cos(a) * 4, p.y + Math.sin(a) * 4);
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'dust') {
      ctx.fillStyle = 'rgba(200, 170, 130, 0.5)';
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + (p.age / p.life) * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'fireball') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
      g.addColorStop(0, '#fff3b0');
      g.addColorStop(0.5, '#ff7a2f');
      g.addColorStop(1, 'rgba(232, 84, 47, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'shockwave') {
      ctx.strokeStyle = 'rgba(216, 232, 176, 0.9)';
      ctx.lineWidth = 5;
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 + (p.age / p.life) * 46, Math.PI, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

// ------------------------------------------------------------------- HUD ----

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3a1520';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#a01e1e');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Chip damage ghost: a pale segment where health was a moment ago.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function meterBar(ctx, x, y, w, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#1d2a4a';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = color;
  const fw = Math.max(0, w * frac);
  if (flip) ctx.fillRect(x + w - fw, y, fw, 8);
  else ctx.fillRect(x, y, fw, 8);
  // A full meter glows gold so the player knows the special is ready.
  if (frac >= 0.5) {
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2.5, y - 2.5, w + 5, 13);
  }
}

export function drawHUD(ctx, game) {
  const { p1, p2, timer, round } = game;
  ctx.textBaseline = 'alphabetic';
  // Player 1: left bar drains from the right; player 2 mirrors it.
  healthBar(ctx, 40, 28, 480, 26, p1.health / p1.maxHealth, p1.def.color, false);
  healthBar(ctx, 760, 28, 480, 26, p2.health / p2.maxHealth, p2.def.color, true);
  meterBar(ctx, 40, 62, 240, p1.meter / 100, '#ffb03a', false);
  meterBar(ctx, 1000, 62, 240, p2.meter / 100, '#ffb03a', true);
  // Names and round pips.
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name.toUpperCase(), 40, 96);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name.toUpperCase(), 1240, 96);
  drawPips(ctx, 40, 104, p1.roundsWon, '#ffb03a');
  drawPips(ctx, 1240, 104, p2.roundsWon, '#ffb03a', true);
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(640, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb03a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer / 60))), 640, 53);
  // Round label under the timer.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(`ROUND ${round}`, 640, 96);
}

function drawPips(ctx, x, y, won, color, flip = false) {
  for (let i = 0; i < 2; i += 1) {
    const px = flip ? x - i * 26 : x + i * 26;
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(px + (flip ? -8 : 8), y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ------------------------------------------------------------ announcements ----

export function drawBanner(ctx, text, sub, frame, total) {
  const inT = Math.min(1, frame / 12);
  const outT = frame > total - 12 ? Math.max(0, (total - frame) / 12) : 1;
  const a = Math.min(inT, outT);
  const scale = 1 + (1 - inT) * 0.6;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 8, 0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd678';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 26px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ menus ----

export function drawTitle(ctx, t, hover) {
  drawStage(ctx, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 8, 8, 0.45)';
  ctx.fillRect(0, 120, 1280, 300);
  ctx.font = '900 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1c0f2e';
  ctx.strokeText('EMBER CLASH', 640, 240);
  const grad = ctx.createLinearGradient(0, 170, 0, 250);
  grad.addColorStop(0, '#ffb03a');
  grad.addColorStop(1, '#e8542f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 240);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game on one keyboard', 640, 292);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('Player 1: A D move · W jump · S block · F punch · G kick · H special', 640, 340);
  ctx.fillText('Player 2: ← → move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 372);
  // Start button.
  const btn = { x: 520, y: 440, w: 240, h: 64 };
  const over = hover.x >= btn.x && hover.x <= btn.x + btn.w && hover.y >= btn.y && hover.y <= btn.y + btn.h;
  ctx.fillStyle = over ? '#ffb03a' : '#e8542f';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1c0f2e';
  ctx.font = '900 30px sans-serif';
  ctx.fillText('FIGHT', 640, 482);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.fillText('Best of 3 rounds · 60 seconds · first to 2 round wins', 640, 540);
  return { start: btn };
}

export function drawSelect(ctx, sel, hover) {
  drawStage(ctx, 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 8, 8, 0.5)';
  ctx.fillRect(0, 90, 1280, 460);
  ctx.font = '900 54px sans-serif';
  ctx.fillStyle = '#ffd678';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 160);
  const cards = [];
  FIGHTER_ORDER.forEach((id, i) => {
    const x = 290 + i * 300;
    const card = { x: x - 120, y: 200, w: 240, h: 250, id };
    cards.push(card);
    const picked1 = sel.p1 === id;
    const picked2 = sel.p2 === id;
    ctx.fillStyle = picked1 || picked2 ? '#2b1d4e' : 'rgba(30, 16, 40, 0.85)';
    roundRect(ctx, card.x, card.y, card.w, card.h, 14);
    ctx.fill();
    ctx.lineWidth = picked1 || picked2 ? 5 : 2;
    ctx.strokeStyle = picked1 ? '#ffb03a' : picked2 ? '#aee2ff' : 'rgba(255, 255, 255, 0.3)';
    ctx.stroke();
    // Fighter portrait: a big head-and-shoulders crop of the vector figure.
    drawPortrait(ctx, id, x, 295);
    ctx.font = '900 30px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(id.toUpperCase(), x, 400);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffe08a';
    const titles = { ember: 'The Fox Brawler', gale: 'The Crane Striker', boulder: 'The Ridge Golem' };
    ctx.fillText(titles[id], x, 428);
    if (picked1) {
      ctx.fillStyle = '#ffb03a';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('★ PLAYER 1', x, 196);
    }
    if (picked2) {
      ctx.fillStyle = '#aee2ff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('★ PLAYER 2', x, picked1 ? 176 : 196);
    }
  });
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P1: A / D to pick, F to lock in · P2: ← / → to pick, , to lock in · C toggles CPU for P2', 640, 500);
  // CPU toggle + start.
  const cpuBtn = { x: 440, y: 516, w: 180, h: 44 };
  ctx.fillStyle = sel.cpu ? '#3f8fd2' : 'rgba(255,255,255,0.2)';
  roundRect(ctx, cpuBtn.x, cpuBtn.y, cpuBtn.w, cpuBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(sel.cpu ? 'P2: CPU ✓' : 'P2: CPU ○', 530, 544);
  const startBtn = { x: 660, y: 516, w: 180, h: 44 };
  const ready = sel.p1 && sel.p2;
  ctx.fillStyle = ready ? '#e8542f' : 'rgba(255,255,255,0.2)';
  roundRect(ctx, startBtn.x, startBtn.y, startBtn.w, startBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('START FIGHT', 750, 544);
  return { cards, cpu: cpuBtn, start: startBtn };
}

function drawPortrait(ctx, id, x, y) {
  // A head-and-shoulders portrait using the same head shapes as the fighter.
  const colors = {
    ember: { color: '#e8542f', dark: '#8f2a12', accent: '#ffb03a' },
    gale: { color: '#3f8fd2', dark: '#1d4e7d', accent: '#aee2ff' },
    boulder: { color: '#6f9e4f', dark: '#334d22', accent: '#d8e8b0' },
  };
  const d = colors[id];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.8, 1.8);
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-20, 34);
  ctx.quadraticCurveTo(0, 22, 20, 34);
  ctx.lineTo(16, 52);
  ctx.lineTo(-16, 52);
  ctx.closePath();
  ctx.fill();
  const fake = { def: { id, color: d.color, dark: d.dark, accent: d.accent }, stateFrame: 0 };
  head(ctx, { id, color: d.color, dark: d.dark, accent: d.accent }, 0, 8, fake);
  ctx.restore();
}
