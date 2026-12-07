// pitch-renderer.js — one job: draw everything on the canvas. Pitch, goals,
// players, ball, crowd, scoreboard, clock, title and full-time screens.
// It reads state; it never mutates it.

import { BALL, PITCH, PLAYER, TEAMS } from './match-config.js';
import { PHASE, matchClockText } from './match-state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Night-match grass with mowing stripes.
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(0, 150, PITCH.width, PITCH.groundY - 150);
  for (let i = 0; i < 10; i += 1) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(i * 128, 150, 128, PITCH.groundY - 150);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(48, 168, PITCH.width - 96, PITCH.groundY - 186);
  // Halfway line.
  ctx.beginPath();
  ctx.moveTo(PITCH.width / 2, 168);
  ctx.lineTo(PITCH.width / 2, PITCH.groundY - 18);
  ctx.stroke();
  // Centre circle + spot.
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, (168 + PITCH.groundY - 18) / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, (168 + PITCH.groundY - 18) / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(48, 300, 130, 200);
  ctx.strokeRect(PITCH.width - 178, 300, 130, 200);
  // Penalty spots.
  ctx.beginPath();
  ctx.arc(140, 400, 4, 0, Math.PI * 2);
  ctx.arc(PITCH.width - 140, 400, 4, 0, Math.PI * 2);
  ctx.fill();
  // Corner arcs.
  for (const [cx, cy, a0] of [[48, 168, 0], [PITCH.width - 48, 168, Math.PI / 2], [48, PITCH.groundY - 18, -Math.PI / 2], [PITCH.width - 48, PITCH.groundY - 18, Math.PI]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  // Ground line.
  ctx.fillStyle = '#3a6b2f';
  ctx.fillRect(0, PITCH.groundY, PITCH.width, PITCH.height - PITCH.groundY);
  ctx.fillStyle = '#2c5526';
  ctx.fillRect(0, PITCH.groundY, PITCH.width, 6);
}

function drawGoal(ctx, side) {
  const isLeft = side === 'left';
  const x = isLeft ? 0 : PITCH.width - PITCH.goalDepth;
  const top = PITCH.crossbarY;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, top, PITCH.goalDepth, PITCH.groundY - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let gy = top + 12; gy < PITCH.groundY; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + PITCH.goalDepth, gy);
    ctx.stroke();
  }
  for (let gx = x + 10; gx < x + PITCH.goalDepth; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, PITCH.groundY);
    ctx.stroke();
  }
  // Posts + crossbar.
  ctx.fillStyle = '#ffffff';
  const postX = isLeft ? PITCH.goalDepth - PITCH.goalPostWidth : PITCH.width - PITCH.goalDepth;
  ctx.fillRect(postX, top, PITCH.goalPostWidth, PITCH.groundY - top);
  ctx.fillRect(isLeft ? 0 : PITCH.width - PITCH.goalDepth, top, PITCH.goalDepth, PITCH.goalPostWidth);
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  const w = PLAYER.width;
  const h = PLAYER.height;
  const top = player.y - h;
  const bob = player.onGround && Math.abs(player.vx) > 10 ? Math.sin(time * 14 + player.x * 0.05) * 2 : 0;
  const lean = player.vx * 0.00012;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(lean);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.62, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs (two, animated when running).
  const legSwing = player.onGround && Math.abs(player.vx) > 10 ? Math.sin(time * 16) * 7 : 0;
  ctx.fillStyle = '#101828';
  ctx.fillRect(-9 + legSwing, -22 + bob, 7, 22 - bob);
  ctx.fillRect(2 - legSwing, -22 - bob, 7, 22 + bob);
  // Socks.
  ctx.fillStyle = team.socks;
  ctx.fillRect(-9 + legSwing, -8, 7, 8);
  ctx.fillRect(2 - legSwing, -8, 7, 8);
  // Shirt.
  ctx.fillStyle = team.shirt;
  ctx.restore();
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(lean);
  ctx.fillStyle = team.shirt;
  roundRect(ctx, -w / 2, -h + 12, w, 30, 6);
  ctx.fill();
  // Shorts.
  ctx.fillStyle = team.shorts;
  ctx.fillRect(-w / 2 + 2, -h + 40, w - 4, 10);
  // Arms.
  ctx.fillStyle = team.shirt;
  ctx.fillRect(-w / 2 - 5, -h + 16, 5, 20);
  ctx.fillRect(w / 2, -h + 16, 5, 20);
  // Head.
  ctx.fillStyle = player.skinTone;
  ctx.beginPath();
  ctx.arc(0, -h + 4, 10, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(0, -h + 2, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -h + 27);
  ctx.restore();

  // Controlled-player ring + name tag.
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 8, 30, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = `${player.name}  •  YOU`;
    ctx.font = 'bold 12px Arial, sans-serif';
    const tw = ctx.measureText(label).width;
    roundRect(ctx, player.x - tw / 2 - 6, top - 26, tw + 12, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(label, player.x, top - 17);
  }

  // Stamina bar above the controlled player.
  if (isControlled) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(player.x - bw / 2, top - 38, bw, 5);
    ctx.fillStyle = player.stamina > 30 ? '#7ee081' : '#f4a259';
    ctx.fillRect(player.x - bw / 2, top - 38, bw * (player.stamina / 100), 5);
  }
}

function drawBall(ctx, ball, time) {
  // Shadow scales with height.
  const heightAboveGround = PITCH.groundY - ball.y;
  const shadowScale = Math.max(0.35, 1 - heightAboveGround / 420);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, PITCH.groundY + 4, BALL.radius * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with black pentagons, spinning.
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin * 40 + time * 0.4 * Math.sign(ball.vx || 1) * 0);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + ball.spin * 8;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrowd(ctx, crowd, time) {
  // Stands backdrop.
  ctx.fillStyle = '#1d2b4a';
  ctx.fillRect(0, 60, PITCH.width, 92);
  ctx.fillStyle = '#16223a';
  ctx.fillRect(0, 148, PITCH.width, 6);
  for (const fan of crowd.fans) {
    const jump = crowd.excitement * Math.abs(Math.sin(time * fan.bounceSpeed + fan.bouncePhase)) * 12;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards.
  ctx.fillStyle = '#f4d35e';
  ctx.fillRect(0, 154, PITCH.width, 14);
  ctx.fillStyle = '#1d2b4a';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUNDAY LEAGUE HEROES  •  COMMUNITY CUP FINAL  •  KICK-OFF 16:00', PITCH.width / 2, 161);
}

function drawScoreboard(ctx, match) {
  const cx = PITCH.width / 2;
  ctx.fillStyle = 'rgba(10,16,32,0.88)';
  roundRect(ctx, cx - 190, 8, 380, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 190, 8, 380, 46, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.shortName}  ${match.score.home}  :  ${match.score.away}  ${TEAMS.away.shortName}`, cx, 24);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(`⏱ ${matchClockText(match)}   •   FIRST TO ${3}`, cx, 42);
}

function drawParticles(ctx, crowd) {
  for (const p of crowd.particles) {
    if (p.kind === 'confetti') {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
      ctx.globalAlpha = 1;
    } else if (p.kind === 'banner') {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold ${p.size}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 8;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }
}

function drawGoalFlash(ctx, match) {
  const alpha = Math.max(0, 1 - match.phaseTime / 2.2) * 0.35;
  ctx.fillStyle = `rgba(255,209,102,${alpha})`;
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 10;
  ctx.strokeText(match.goalMessage, PITCH.width / 2, 300);
  ctx.fillText(match.goalMessage, PITCH.width / 2, 300);
}

function drawCountdown(ctx, match) {
  const n = Math.ceil(3 - match.phaseTime);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 120px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(1, n)), PITCH.width / 2, 330);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('KICK-OFF INCOMING — ARROWS/WASD TO MOVE, SPACE TO JUMP, X OR CLICK TO SHOOT', PITCH.width / 2, 440);
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8,14,30,0.72)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText('SUNDAY LEAGUE', PITCH.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText('HEROES', PITCH.width / 2, 292);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('2v2 side-view physics soccer  •  first to 3 goals, or most goals in 2 minutes', PITCH.width / 2, 360);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Arial, sans-serif';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', PITCH.width / 2, 430);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#c9d4e6';
  ctx.fillText('Move: ← → or A / D      Jump / head: ↑ / W / Space      Kick: X / K      Aimed shot: click where you want the ball to go', PITCH.width / 2, 480);
  ctx.fillText('Sprint: Shift (drains stamina)      Switch player: C      Pause: P      Rematch: R', PITCH.width / 2, 508);
  ctx.fillText('Rovers (red) vs Athletic (blue) — Community Cup Final, Meadow Lane', PITCH.width / 2, 548);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(8,14,30,0.78)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const title = match.winner === 'draw'
    ? 'FULL TIME — A DRAW!'
    : `FULL TIME — ${match.winner === 'home' ? TEAMS.home.name : TEAMS.away.name} WIN!`;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.fillText(title, PITCH.width / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.shortName} ${match.score.home} – ${match.score.away} ${TEAMS.away.shortName}`, PITCH.width / 2, 290);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#e8e8e8';
  let y = 370;
  if (match.events.length === 0) {
    ctx.fillText('No goals — a defensive masterclass. The crowd goes home hungry.', PITCH.width / 2, y);
  } else {
    for (const ev of match.events) {
      ctx.fillText(`${ev.time}  —  ${ev.text}`, PITCH.width / 2, y);
      y += 30;
    }
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK REMATCH TO PLAY AGAIN', PITCH.width / 2, y + 40);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', PITCH.width / 2, 330);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('Press P to resume', PITCH.width / 2, 390);
}

export function renderFrame(ctx, match, crowd, time) {
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);
  // Sky above the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, 60);
  sky.addColorStop(0, '#0e1a33');
  sky.addColorStop(1, '#274b7a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PITCH.width, 60);
  drawCrowd(ctx, crowd, time);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  const controlled = match.home[match.controlledIndex];
  for (const p of match.away) drawPlayer(ctx, p, false, time);
  for (const p of match.home) drawPlayer(ctx, p, p === controlled && match.phase !== PHASE.TITLE, time);
  drawBall(ctx, match.ball, time);
  drawParticles(ctx, crowd);
  drawScoreboard(ctx, match);
  if (match.phase === PHASE.TITLE) drawTitle(ctx, time);
  else if (match.phase === PHASE.COUNTDOWN) drawCountdown(ctx, match);
  else if (match.phase === PHASE.GOAL) drawGoalFlash(ctx, match);
  else if (match.phase === PHASE.FULL_TIME) drawFullTime(ctx, match);
  if (match.paused && match.phase !== PHASE.TITLE) drawPause(ctx);
}
