// Firefly Hollow — everything the eye sees.
// One file, one job: paint the world on a canvas. It never changes game state.
// Layout: the portrait table on the left, a score panel on the right when the
// window is wide enough; the table scales to fit and stays centred.
import { TABLE_W, TABLE_H, BALL_R, FLIPPER_R, LANE_X, LANE_FLOOR_Y, BALLS_PER_GAME } from './config.js';
import { ARCH, RAMP_PATH, RAMP_WIDTH } from './table.js';
import { flipperTip } from './physics.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { createRandom } from './random.js';

const FIREFLIES = (() => {
  const rnd = createRandom(20261209);
  return Array.from({ length: 46 }, () => ({
    x: rnd.next(), y: rnd.next(), r: rnd.range(1, 2.4),
    phase: rnd.range(0, Math.PI * 2), speed: rnd.range(0.4, 1.4),
  }));
})();

function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function layout() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const panelW = w >= 760 ? 320 : 0;
    const availW = w - panelW - 32;
    const scale = Math.max(0.3, Math.min((h - 20) / TABLE_H, availW / TABLE_W));
    const tableW = TABLE_W * scale;
    const tableH = TABLE_H * scale;
    const ox = Math.max(8, (w - panelW - tableW) / 2);
    const oy = Math.max(10, (h - tableH) / 2);
    return { w, h, scale, ox, oy, tableW, tableH, panel: panelW > 0 ? { x: ox + tableW + 20, y: oy, w: panelW, h: tableH } : null };
  }

  function tablePath() {
    ctx.beginPath();
    ctx.moveTo(16, TABLE_H);
    ctx.lineTo(16, ARCH.y);
    ctx.arc(ARCH.x, ARCH.y, ARCH.r, Math.PI, 0);
    ctx.lineTo(TABLE_W - 16, TABLE_H);
    ctx.closePath();
  }

  function drawBackground(L, time) {
    const g = ctx.createLinearGradient(0, 0, 0, L.h);
    g.addColorStop(0, '#04141d');
    g.addColorStop(0.55, '#06231f');
    g.addColorStop(1, '#0a1a12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.w, L.h);
    // Big soft glowcaps in the margins, so a wide window is garden, not void.
    drawMarginMushroom(L.w * 0.07, L.h * 0.78, L.h * 0.16, '#ff9d5c');
    drawMarginMushroom(L.w * 0.93, L.h * 0.3, L.h * 0.13, '#ff6b8a');
    drawMarginMushroom(L.w * 0.06, L.h * 0.22, L.h * 0.1, '#ffb84d');
    drawMarginMushroom(L.w * 0.95, L.h * 0.82, L.h * 0.11, '#7ed957');
    for (const f of FIREFLIES) {
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(time * f.speed + f.phase));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillStyle = '#c8ffb0';
      ctx.beginPath();
      ctx.arc(f.x * L.w, f.y * L.h, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMarginMushroom(x, y, r, hue) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const g = ctx.createRadialGradient(x, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff2cf');
    g.addColorStop(0.5, hue);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.3, r, Math.PI, 0);
    ctx.fill();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x - r * 0.14, y - r * 0.35, r * 0.28, r * 0.7);
    ctx.restore();
  }

  function drawRamp() {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    RAMP_PATH.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(255, 214, 120, 0.20)';
    ctx.lineWidth = RAMP_WIDTH;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 214, 120, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Support posts under the raised track.
    ctx.fillStyle = 'rgba(255, 214, 120, 0.55)';
    for (let i = 1; i < RAMP_PATH.length - 1; i += 2) {
      ctx.beginPath();
      ctx.arc(RAMP_PATH[i].x, RAMP_PATH[i].y + 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBumpers(world) {
    for (const b of world.bumpers) {
      const flash = b.flash;
      const g = ctx.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r + 4);
      g.addColorStop(0, flash > 0.4 ? '#ffffff' : '#ffe9c9');
      g.addColorStop(0.45, b.hue);
      g.addColorStop(1, '#5c1a1a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cap dots, like a glowcap mushroom.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const [dx, dy] of [[-9, -4], [8, -8], [2, 6], [-2, -12]]) {
        ctx.beginPath();
        ctx.arc(b.x + dx, b.y + dy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (flash > 0) {
        ctx.globalAlpha = flash * 0.5;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawSlings(world) {
    for (const s of world.slings) {
      ctx.fillStyle = '#123f33';
      ctx.strokeStyle = '#7fe0c3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.body.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(127, 224, 195, 0.6)';
      ctx.beginPath();
      ctx.moveTo(s.face.x1 + 6, s.face.y1 + 8);
      ctx.lineTo(s.face.x2 - 6, s.face.y2 + 8);
      ctx.stroke();
    }
  }

  function drawTargets(world) {
    for (const t of world.targets) {
      const lit = t.lit || t.flash > 0;
      ctx.fillStyle = lit ? '#8dff6a' : '#1d4a2e';
      ctx.strokeStyle = lit ? '#d6ffb0' : '#4a7a5c';
      ctx.lineWidth = 2;
      roundRect(ctx, t.x, t.y, t.w, t.h, 6);
      ctx.fill();
      ctx.stroke();
      if (lit) {
        ctx.shadowColor = '#8dff6a';
        ctx.shadowBlur = 12;
        roundRect(ctx, t.x, t.y, t.w, t.h, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    ctx.fillStyle = '#bfe9c8';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JARS', 52, 380);
  }

  function drawRollovers(world) {
    for (const r of world.rollovers) {
      if (r.lit) {
        ctx.shadowColor = '#ffd76a';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffd76a';
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
      }
      starPath(ctx, r.x, r.y, r.r);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = r.lit ? '#3a2a00' : '#d8c690';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.letter, r.x, r.y + 0.5);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawFlippers(world) {
    for (const f of [world.flipperL, world.flipperR]) {
      const tip = flipperTip(f);
      ctx.strokeStyle = '#f7b733';
      ctx.lineCap = 'round';
      ctx.lineWidth = FLIPPER_R * 2;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - 3);
      ctx.lineTo(tip.x, tip.y - 3);
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall(world) {
    const b = world.ball;
    for (let i = 0; i < b.trail.length; i++) {
      const p = b.trail[i];
      ctx.globalAlpha = (i / b.trail.length) * 0.25;
      ctx.fillStyle = '#b8ff9e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, BALL_R * (0.4 + 0.6 * (i / b.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowColor = '#a8ff7a';
    ctx.shadowBlur = 16;
    const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, BALL_R + 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#d8ffb0');
    g.addColorStop(1, '#7ed957');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawPlunger(world) {
    if (world.plungerHeld && world.plunger > 0) {
      const h = 120 * world.plunger;
      const g = ctx.createLinearGradient(0, LANE_FLOOR_Y, 0, LANE_FLOOR_Y - 120);
      g.addColorStop(0, '#2aff7a');
      g.addColorStop(1, '#ffdf5c');
      ctx.fillStyle = g;
      roundRect(ctx, 442, LANE_FLOOR_Y - h, 12, h, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#9fb8a8';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(456, 700);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('HOLD SPACE TO PLUNGE', 0, 0);
    ctx.restore();
  }

  function drawPanel(world, L) {
    const p = L.panel;
    if (!p) return;
    ctx.fillStyle = 'rgba(4, 20, 16, 0.72)';
    roundRect(ctx, p.x, p.y, p.w, p.h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127, 224, 195, 0.35)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, p.x, p.y, p.w, p.h, 16);
    ctx.stroke();
    const cx = p.x + p.w / 2;
    let y = p.y + 56;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8dff6a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('FIREFLY HOLLOW', cx, y);
    y += 22;
    ctx.fillStyle = '#9fb8a8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('a night-garden pinball', cx, y);
    y += 54;
    ctx.fillStyle = '#5c8a76';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SCORE', cx, y);
    y += 34;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), cx, y);
    y += 40;
    ctx.fillStyle = '#5c8a76';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('BEST', cx, y);
    y += 24;
    ctx.fillStyle = '#d8c690';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(String(world.best).padStart(6, '0'), cx, y);
    y += 48;
    ctx.fillStyle = '#5c8a76';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('MULTIPLIER', cx, y);
    y += 30;
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(`x${world.multiplier}`, cx, y);
    y += 48;
    ctx.fillStyle = '#5c8a76';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('BALLS', cx, y);
    y += 26;
    for (let i = 0; i < BALLS_PER_GAME; i++) {
      ctx.fillStyle = i < world.ballsLeft ? '#a8ff7a' : 'rgba(168, 255, 122, 0.18)';
      ctx.beginPath();
      ctx.arc(cx - (BALLS_PER_GAME - 1) * 14 + i * 28, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    y += 64;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb8a8';
    ctx.font = '13px system-ui, sans-serif';
    const lines = [
      'Z / ←  left flipper',
      ' /  or  →  right flipper',
      'SPACE  hold to plunge',
      'P  pause    M  mute',
      '',
      'Bumpers 100 · Slings 50',
      'Jars 150 · G-L-O 250',
      'Moonbeam Ramp 500',
    ];
    for (const line of lines) {
      ctx.fillText(line, p.x + 22, y);
      y += 20;
    }
  }

  function drawBanner(world) {
    if (!world.banner) return;
    const a = Math.min(1, world.bannerTime / 0.6);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(world.banner.text, TABLE_W / 2, 470);
    ctx.shadowBlur = 0;
    if (world.banner.sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(world.banner.sub, TABLE_W / 2, 500);
    }
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(3, 12, 10, 0.55)';
    ctx.fillRect(0, 0, TABLE_W, TABLE_H);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#8dff6a';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#c8ffb0';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('FIREFLY', TABLE_W / 2, 300);
    ctx.fillText('HOLLOW', TABLE_W / 2, 348);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d8c690';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('a night-garden pinball', TABLE_W / 2, 382);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start', TABLE_W / 2, 448);
    ctx.fillStyle = '#9fb8a8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Flippers: Z / ←  and  /  or  →', TABLE_W / 2, 482);
    ctx.fillText('Hold SPACE in the lane to plunge', TABLE_W / 2, 504);
    if (world.best > 0) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`Best ${world.best}`, TABLE_W / 2, 548);
    }
  }

  function drawGameOver(world) {
    ctx.fillStyle = 'rgba(3, 12, 10, 0.55)';
    ctx.fillRect(0, 0, TABLE_W, TABLE_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9d9d';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('GAME OVER', TABLE_W / 2, 300);
    if (world.newBest) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST! ★', TABLE_W / 2, 336);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(String(world.score), TABLE_W / 2, 396);
    ctx.fillStyle = '#9fb8a8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Best ${world.best}`, TABLE_W / 2, 426);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Press SPACE to play again', TABLE_W / 2, 480);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3, 12, 10, 0.6)';
    ctx.fillRect(0, 0, TABLE_W, TABLE_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('PAUSED', TABLE_W / 2, 400);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Press P to resume', TABLE_W / 2, 432);
  }

  function drawTableFrame(world) {
    // Playfield body.
    const g = ctx.createLinearGradient(0, 0, 0, TABLE_H);
    g.addColorStop(0, '#0e3a2c');
    g.addColorStop(1, '#0a241c');
    tablePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#7fe0c3';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRamp();
    drawRollovers(world);
    drawTargets(world);
    drawBumpers(world);
    drawSlings(world);
    // Lane divider glow.
    ctx.strokeStyle = 'rgba(127, 224, 195, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(LANE_X, 200);
    ctx.lineTo(LANE_X, 620);
    ctx.stroke();
    drawFlippers(world);
    drawBall(world);
    drawPlunger(world);
    drawBanner(world);
  }

  return {
    draw(world, screen, paused) {
      const L = layout();
      drawBackground(L, world.time);
      ctx.save();
      ctx.translate(L.ox, L.oy);
      ctx.scale(L.scale, L.scale);
      drawTableFrame(world);
      if (screen === SCREEN_TITLE) drawTitle(world);
      else if (screen === SCREEN_OVER) drawGameOver(world);
      else if (paused) drawPaused();
      ctx.restore();
      drawPanel(world, L);
    },
  };
}
