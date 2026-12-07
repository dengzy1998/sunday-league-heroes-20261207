// player-movement.js — one job: the four players. Running, jumping, heading,
// kicking, stamina, and the simple AI that drives the three players you are
// not controlling (teammate support + opponent pressing).

import { BALL, PITCH, PLAYER } from './match-config.js';
import { kickBall } from './ball-physics.js';

export function createPlayer(def, team, skinTone) {
  return {
    name: def.name,
    number: def.number,
    role: def.role,
    team,
    skinTone,
    x: def.startX,
    y: PITCH.groundY, // feet position
    vx: 0,
    vy: 0,
    facing: team === 'home' ? 1 : -1,
    onGround: true,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    kickCooldown: 0,
    airborneFrames: 0,
  };
}

export function resetPlayerToStart(player, def) {
  player.x = def.startX;
  player.y = PITCH.groundY;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.stamina = PLAYER.staminaMax;
  player.kickCooldown = 0;
}

function stepPlayerPhysics(player, dt) {
  player.vy += PLAYER.gravity * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (player.y >= PITCH.groundY) {
    player.y = PITCH.groundY;
    player.vy = 0;
    player.onGround = true;
    player.airborneFrames = 0;
  } else {
    player.onGround = false;
    player.airborneFrames += 1;
  }
  const half = PLAYER.width / 2;
  if (player.x < half + 4) player.x = half + 4;
  if (player.x > PITCH.width - half - 4) player.x = PITCH.width - half - 4;
}

export function movePlayer(player, direction, sprint, dt) {
  const wantSprint = sprint && player.stamina > 8 && direction !== 0;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.runSpeed;
  player.sprinting = wantSprint;
  player.vx = direction * speed;
  if (direction !== 0) player.facing = direction;
  if (wantSprint) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrainPerSecond * dt);
  else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegenPerSecond * dt);
  stepPlayerPhysics(player, dt);
}

export function jumpPlayer(player) {
  if (!player.onGround) return false;
  player.vy = -PLAYER.jumpVelocity;
  player.onGround = false;
  return true;
}

// Kick or header: returns 'kick' | 'header' | null.
export function tryKick(player, ball, aim) {
  if (player.kickCooldown > 0) return null;
  const headY = player.y - PLAYER.height + 8;
  const bodyY = player.y - PLAYER.height / 2;
  const dx = ball.x - player.x;
  const dy = ball.y - bodyY;
  const distance = Math.hypot(dx, dy);
  const headDistance = Math.hypot(dx, ball.y - headY);
  const inRange = distance < PLAYER.kickRange || headDistance < PLAYER.kickRange;
  if (!inRange) return null;

  const attackDir = player.team === 'home' ? 1 : -1;
  let angle;
  let power;
  let kind;
  if (!player.onGround && headDistance <= distance) {
    // Header: ball meets the head in the air, loops it goalward.
    kind = 'header';
    power = PLAYER.headerPower;
    angle = attackDir > 0 ? -Math.PI / 3.4 : -Math.PI + Math.PI / 3.4;
  } else if (aim) {
    // Aimed shot: mouse click sets the direction, lofted a little.
    kind = 'kick';
    const aimDx = aim.x - ball.x;
    const aimDy = aim.y - ball.y;
    angle = Math.atan2(aimDy, aimDx);
    power = PLAYER.kickPower;
  } else {
    // Plain kick: drive it toward the opponent's goal, slightly up.
    kind = 'kick';
    power = PLAYER.kickPower;
    angle = attackDir > 0 ? -Math.PI / 7 : -Math.PI + Math.PI / 7;
  }
  kickBall(ball, player.x, bodyY, power, angle, player.team);
  player.kickCooldown = 0.32;
  player.stamina = Math.max(0, player.stamina - PLAYER.staminaKickCost);
  return kind;
}

export function tickCooldowns(player, dt) {
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
}

// --- Simple AI: chase the ball when closest, hold shape otherwise. ---
export function driveAiPlayer(player, ball, teammates, opponents, dt) {
  const attackDir = player.team === 'home' ? 1 : -1;
  const myGoalX = player.team === 'home' ? PITCH.goalDepth : PITCH.width - PITCH.goalDepth;
  const theirGoalX = player.team === 'home' ? PITCH.width - PITCH.goalDepth : PITCH.goalDepth;

  // Am I the closest teammate to the ball?
  const myDist = Math.abs(ball.x - player.x);
  const closest = teammates.every((t) => t === player || Math.abs(ball.x - t.x) >= myDist - 4);

  let direction = 0;
  let sprint = false;
  let wantJump = false;
  let wantKick = false;

  if (closest) {
    const dx = ball.x - player.x;
    direction = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
    sprint = Math.abs(dx) > 170;
    // Jump to meet a high ball, or to head it.
    if (ball.y < player.y - 90 && Math.abs(dx) < 60) wantJump = true;
    if (Math.abs(dx) < 55 && Math.abs(ball.y - (player.y - 30)) < 70) wantKick = true;
  } else {
    // Support: hold a spot between the ball and our own goal, goal-side.
    const supportX = myGoalX + (ball.x - myGoalX) * 0.55;
    const dx = supportX - player.x;
    direction = Math.abs(dx) > 24 ? Math.sign(dx) : 0;
  }

  // Never let the ball roll past us into our goal without a challenge.
  const ballThreatening = (player.team === 'home' && ball.x < 320 && ball.vx < -60) ||
    (player.team === 'away' && ball.x > PITCH.width - 320 && ball.vx > 60);
  if (ballThreatening && Math.abs(ball.x - player.x) < 260) {
    direction = Math.sign(ball.x - player.x);
    sprint = true;
  }

  movePlayer(player, direction, sprint, dt);
  if (wantJump) jumpPlayer(player);
  if (wantKick) {
    const aim = { x: theirGoalX, y: PITCH.crossbarY + 60 };
    tryKick(player, ball, aim);
  }
  tickCooldowns(player, dt);
}
